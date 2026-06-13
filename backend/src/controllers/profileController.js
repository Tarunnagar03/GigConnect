import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import { getCache, setCache, clearCacheByPrefix } from '../utils/cache.js';

// Configure Cloudinary only if real credentials are set
if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME !== 'placeholder') {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key:    process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}


// ─── GET PUBLIC PROFILE (by ID) ───────────────────────────────────
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || !user.isActive) return next(new AppError('User not found', 404));
    res.json({ success: true, data: { user, profileScore: user.getProfileScore() } });
  } catch (err) {
    next(err);
  }
};

// ─── UPDATE MY PROFILE ────────────────────────────────────────────
export const updateProfile = async (req, res, next) => {
  try {
    const {
      name, phone, location,
      // Freelancer fields
      title, bio, category, skills, hourlyRate, availability,
      experience, languages, education, responseTime,
      // Client fields
      companyName, companyWebsite, industry, clientBio,
    } = req.body;

    const user = await User.findById(req.user._id);

    // Core fields
    if (name)     user.name  = name;
    if (phone)    user.phone = phone;
    // Location: update only the scalar text fields; never overwrite
    // the GeoJSON coordinates subdocument (that causes a Mongoose cast error
    // when the frontend doesn't send coordinates).
    if (location) {
      if (location.city    !== undefined) user.location.city    = location.city;
      if (location.state   !== undefined) user.location.state   = location.state;
      if (location.country !== undefined) user.location.country = location.country;
      // Only update coordinates when explicitly provided and valid
      if (
        location.coordinates &&
        Array.isArray(location.coordinates.coordinates) &&
        location.coordinates.coordinates.length === 2
      ) {
        user.location.coordinates = location.coordinates;
      }
    }

    // Role-specific updates
    if (user.role === 'freelancer') {
      if (title)        user.freelancerProfile.title        = title;
      if (bio)          user.freelancerProfile.bio          = bio;
      if (category)     user.freelancerProfile.category     = category;
      if (skills)       user.freelancerProfile.skills       = skills;
      if (hourlyRate !== undefined) user.freelancerProfile.hourlyRate = hourlyRate;
      if (availability) user.freelancerProfile.availability = availability;
      if (experience)   user.freelancerProfile.experience   = experience;
      if (languages)    user.freelancerProfile.languages    = languages;
      if (education)    user.freelancerProfile.education    = education;
      if (responseTime) user.freelancerProfile.responseTime = responseTime;
    }

    if (user.role === 'client') {
      if (companyName)    user.clientProfile.companyName    = companyName;
      if (companyWebsite) user.clientProfile.companyWebsite = companyWebsite;
      if (industry)       user.clientProfile.industry       = industry;
      if (clientBio)      user.clientProfile.bio            = clientBio;
    }

    await user.save();

    // Invalidate freelancer search cache
    clearCacheByPrefix('freelancers:query:').catch(err => console.error('Cache clear error:', err));

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user, profileScore: user.getProfileScore() },
    });
  } catch (err) {
    next(err);
  }
};

// ─── UPLOAD AVATAR ────────────────────────────────────────────────
export const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) return next(new AppError('No image provided', 400));

    let avatarUrl = '';

    // Check if Cloudinary is configured
    const isCloudinaryConfigured = process.env.CLOUDINARY_CLOUD_NAME && 
                                  process.env.CLOUDINARY_CLOUD_NAME !== 'placeholder' &&
                                  process.env.CLOUDINARY_API_KEY &&
                                  process.env.CLOUDINARY_API_KEY !== 'placeholder';

    if (isCloudinaryConfigured) {
      // Upload to Cloudinary
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: 'gigconnect/avatars',
        width: 400, height: 400, crop: 'fill', quality: 'auto',
      });
      avatarUrl = result.secure_url;

      // Clean up the local temp file after uploading to Cloudinary
      fs.promises.unlink(req.file.path).catch(err => {
        console.error('Failed to delete temp file:', err);
      });
    } else {
      // Local dev mode fallback: Serve the file statically from uploads/
      avatarUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl },
      { new: true }
    );

    // Invalidate freelancer search cache
    clearCacheByPrefix('freelancers:query:').catch(err => console.error('Cache clear error:', err));

    res.json({ success: true, message: 'Avatar updated successfully', data: { avatarUrl: user.avatar } });
  } catch (err) {
    // If an error happens, clean up the local file if it exists
    if (req.file && req.file.path) {
      fs.promises.unlink(req.file.path).catch(() => {});
    }
    next(err);
  }
};

// ─── ADD PORTFOLIO ITEM ───────────────────────────────────────────
export const addPortfolioItem = async (req, res, next) => {
  try {
    const { title, description, imageUrl, link } = req.body;
    const user = await User.findById(req.user._id);

    if (user.role !== 'freelancer')
      return next(new AppError('Only freelancers can add portfolio items', 403));

    user.freelancerProfile.portfolio.push({ title, description, imageUrl, link });
    await user.save();

    // Invalidate freelancer search cache
    clearCacheByPrefix('freelancers:query:').catch(err => console.error('Cache clear error:', err));

    res.status(201).json({
      success: true,
      message: 'Portfolio item added',
      data: { portfolio: user.freelancerProfile.portfolio },
    });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE PORTFOLIO ITEM ────────────────────────────────────────
export const deletePortfolioItem = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.freelancerProfile.portfolio = user.freelancerProfile.portfolio.filter(
      (item) => item._id.toString() !== req.params.itemId
    );
    await user.save();

    // Invalidate freelancer search cache
    clearCacheByPrefix('freelancers:query:').catch(err => console.error('Cache clear error:', err));

    res.json({ success: true, message: 'Portfolio item removed' });
  } catch (err) {
    next(err);
  }
};

// ─── GET ALL FREELANCERS (Directory) ─────────────────────────────
export const getFreelancers = async (req, res, next) => {
  try {
    const cacheKey = `freelancers:query:${req.originalUrl}`;
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      console.log(`⚡ Freelancers cache hit for key: ${cacheKey}`);
      return res.json(cachedData);
    }

    const {
      category, skill, minRate, maxRate, availability,
      search, lat, lng, radius, rating, sort = 'rating_desc',
      page = 1, limit = 12,
    } = req.query;

    const filter = { role: 'freelancer', isActive: true };
    
    if (category) filter['freelancerProfile.category'] = category;
    
    if (skill) {
      const skillArray = Array.isArray(skill) ? skill : skill.split(',').map(s => s.trim());
      filter['freelancerProfile.skills'] = { $in: skillArray };
    }
    
    if (availability) filter['freelancerProfile.availability'] = availability;
    
    if (minRate || maxRate) {
      filter['freelancerProfile.hourlyRate'] = {};
      if (minRate) filter['freelancerProfile.hourlyRate'].$gte = Number(minRate);
      if (maxRate) filter['freelancerProfile.hourlyRate'].$lte = Number(maxRate);
    }

    if (rating) {
      filter['rating.average'] = { $gte: Number(rating) };
      filter['rating.count'] = { $gte: 3 };
    }

    // Full-Text Search
    if (search && search.trim() !== '') {
      filter.$text = { $search: search.trim() };
    }

    // Geospatial Proximity Search
    let proximityActive = false;
    if (lat && lng && radius) {
      filter['location.coordinates'] = {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [Number(lng), Number(lat)],
          },
          $maxDistance: Number(radius) * 1000,
        },
      };
      proximityActive = true;
    }

    const sortMap = {
      rating_desc: { 'rating.average': -1 },
      rate_asc:    { 'freelancerProfile.hourlyRate': 1 },
      rate_desc:   { 'freelancerProfile.hourlyRate': -1 },
      relevance:   { score: { $meta: 'textScore' } },
    };

    let sortQuery;
    if (proximityActive) {
      // nearSphere handles proximity sorting
      sortQuery = {};
    } else if (sort === 'relevance' && search) {
      sortQuery = sortMap.relevance;
    } else {
      sortQuery = sortMap[sort] || sortMap.rating_desc;
    }

    const skip  = (Number(page) - 1) * Number(limit);
    
    let total;
    try {
      total = await User.countDocuments(filter);
    } catch (countErr) {
      // Fallback in case of nearSphere query restrictions
      const allMatching = await User.find(filter).select('_id');
      total = allMatching.length;
    }

    let queryBuilder = User.find(filter).select('name avatar location rating freelancerProfile');

    if (sort === 'relevance' && search && !proximityActive) {
      queryBuilder = queryBuilder.select({ score: { $meta: 'textScore' } });
    }

    if (Object.keys(sortQuery).length > 0) {
      queryBuilder = queryBuilder.sort(sortQuery);
    }

    const freelancers = await queryBuilder.skip(skip).limit(Number(limit));

    const responsePayload = {
      success: true,
      data: {
        freelancers,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      },
    };

    // Store in cache for 5 minutes (300 seconds)
    setCache(cacheKey, responsePayload, 300).catch(err => console.error('Cache set error:', err));

    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
};
