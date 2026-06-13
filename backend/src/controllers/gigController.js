import Gig  from '../models/Gig.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { getCache, setCache, clearCacheByPrefix } from '../utils/cache.js';

// ─── Helper: Validate budget ──────────────────────────────────────
const validateBudget = (budget, next) => {
  if (!budget) return next(new AppError('Budget information is required', 400));
  const { minAmount, maxAmount } = budget;
  if (minAmount == null || maxAmount == null)
    return next(new AppError('Both minAmount and maxAmount are required', 400));
  if (Number(minAmount) < 1)
    return next(new AppError('Minimum budget must be at least ₹1', 400));
  if (Number(maxAmount) < Number(minAmount))
    return next(new AppError('Maximum budget must be ≥ minimum budget', 400));
  return true;
};

// ─── CREATE GIG ───────────────────────────────────────────────────
export const createGig = async (req, res, next) => {
  try {
    const {
      title, description, category, skills,
      budget, deadline, deliverables, location,
      attachments, publishNow,
    } = req.body;

    // Validate required fields
    if (!title || title.trim().length < 10)
      return next(new AppError('Title must be at least 10 characters', 400));
    if (!description || description.trim().length < 30)
      return next(new AppError('Description must be at least 30 characters', 400));
    if (!category)
      return next(new AppError('Category is required', 400));

    if (validateBudget(budget, next) !== true) return;

    // Budget validation
    if (budget.minAmount != null && budget.maxAmount != null) {
      if (Number(budget.maxAmount) < Number(budget.minAmount)) {
        return next(new AppError('Maximum budget must be ≥ minimum budget', 400));
      }
    }

    const gig = await Gig.create({
      clientId: req.user._id,
      title:    title.trim(),
      description: description.trim(),
      category,
      skills:       skills       || [],
      budget:       budget       || {},
      deadline:     deadline     || null,
      deliverables: deliverables || [],
      location:     location     || {},
      attachments:  attachments  || [],
      status: publishNow ? 'active' : 'draft',
    });

    // Update client's totalGigsPosted counter
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'clientProfile.totalGigsPosted': 1 },
    });

    // Invalidate search cache
    clearCacheByPrefix('gigs:query:').catch(err => console.error('Cache clear error:', err));

    res.status(201).json({
      success: true,
      message: publishNow ? 'Gig published successfully!' : 'Gig saved as draft.',
      data: { gig },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET SINGLE GIG (public) ──────────────────────────────────────
export const getGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id)
      .populate('clientId', 'name avatar location rating clientProfile')
      .populate('assignedFreelancerId', 'name avatar rating freelancerProfile');

    if (!gig || gig.status === 'cancelled')
      return next(new AppError('Gig not found', 404));

    // Increment view count silently (fire-and-forget)
    Gig.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } }).exec();

    res.json({ success: true, data: { gig } });
  } catch (err) {
    next(err);
  }
};

// ─── UPDATE GIG ──────────────────────────────────────────────────
export const updateGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) return next(new AppError('Gig not found', 404));

    // Authorization: only the owner can edit
    if (gig.clientId.toString() !== req.user._id.toString())
      return next(new AppError('You are not authorized to edit this gig', 403));

    // Cannot edit a completed or in_progress gig
    if (['in_progress', 'completed'].includes(gig.status))
      return next(new AppError(`Cannot edit a gig that is ${gig.status}`, 400));

    const allowed = [
      'title', 'description', 'category', 'skills',
      'budget', 'deadline', 'deliverables', 'location',
      'attachments', 'status',
    ];

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        gig[field] = req.body[field];
      }
    });

    // Budget cross-validation if updated
    if (req.body.budget) {
      const { minAmount, maxAmount } = gig.budget;
      if (Number(maxAmount) < Number(minAmount)) {
        return next(new AppError('Maximum budget must be ≥ minimum budget', 400));
      }
    }

    await gig.save();

    // Invalidate search cache
    clearCacheByPrefix('gigs:query:').catch(err => console.error('Cache clear error:', err));

    res.json({
      success: true,
      message: 'Gig updated successfully',
      data: { gig },
    });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE / CANCEL GIG ─────────────────────────────────────────
export const deleteGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) return next(new AppError('Gig not found', 404));

    if (gig.clientId.toString() !== req.user._id.toString())
      return next(new AppError('You are not authorized to delete this gig', 403));

    if (gig.status === 'in_progress')
      return next(new AppError('Cannot cancel a gig that is already in progress', 400));

    // Soft delete: mark as cancelled rather than hard-deleting
    gig.status = 'cancelled';
    await gig.save();

    // Invalidate search cache
    clearCacheByPrefix('gigs:query:').catch(err => console.error('Cache clear error:', err));

    res.json({ success: true, message: 'Gig cancelled successfully' });
  } catch (err) {
    next(err);
  }
};

// ─── GET MY GIGS (client's own) ───────────────────────────────────
export const getMyGigs = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { clientId: req.user._id };

    // If no status filter is given, show everything except cancelled
    // unless explicitly requested
    if (status && status !== 'all') {
      filter.status = status;
    }
    // If "all" or no filter, exclude hard-cancelled only when explicitly listing
    // (keep cancelled in "all" view so client can see history)

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Gig.countDocuments(filter);
    const gigs  = await Gig.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      data: {
        gigs,
        pagination: {
          total,
          page:  Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET ALL GIGS (public browse) ────────────────────────────────
export const getAllGigs = async (req, res, next) => {
  try {
    const cacheKey = `gigs:query:${req.originalUrl}`;
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      console.log(`⚡ Gigs cache hit for key: ${cacheKey}`);
      return res.json(cachedData);
    }

    const {
      category, skill, minBudget, maxBudget,
      budgetType, sort = 'newest',
      search, lat, lng, radius,
      page = 1, limit = 12,
    } = req.query;

    // Only show active gigs publicly
    const filter = { status: 'active' };

    if (category) filter.category  = category;
    
    if (skill) {
      const skillArray = Array.isArray(skill) ? skill : skill.split(',').map(s => s.trim());
      filter.skills = { $in: skillArray };
    }

    if (budgetType) filter['budget.type'] = budgetType;
    
    if (minBudget || maxBudget) {
      filter['budget.minAmount'] = {};
      if (minBudget) filter['budget.minAmount'].$gte = Number(minBudget);
      if (maxBudget) filter['budget.maxAmount'] = { $lte: Number(maxBudget) };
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
          $maxDistance: Number(radius) * 1000, // Convert km to meters
        },
      };
      proximityActive = true;
    }

    const sortMap = {
      newest:       { createdAt: -1 },
      oldest:       { createdAt:  1 },
      budget_high:  { 'budget.maxAmount': -1 },
      budget_low:   { 'budget.minAmount':  1 },
      most_applied: { applicationCount: -1 },
      relevance:    { score: { $meta: 'textScore' } },
    };

    // If proximity search is active, we let MongoDB handle the distance sorting (nearSphere automatically sorts by distance).
    // Otherwise, we use the specified sort.
    let sortQuery;
    if (proximityActive) {
      // NearSphere does not allow another sort order in basic queries without aggregation
      sortQuery = {};
    } else if (sort === 'relevance' && search) {
      sortQuery = sortMap.relevance;
    } else {
      sortQuery = sortMap[sort] || sortMap.newest;
    }

    const skip  = (Number(page) - 1) * Number(limit);
    
    // countDocuments can fail or omit nearSphere in some cases; we handle counts safely
    let total;
    try {
      total = await Gig.countDocuments(filter);
    } catch (countErr) {
      // Fallback: If countDocuments fails due to $nearSphere, count all matches or run count
      const allMatching = await Gig.find(filter).select('_id');
      total = allMatching.length;
    }

    let queryBuilder = Gig.find(filter).populate('clientId', 'name avatar rating location clientProfile');
    
    if (sort === 'relevance' && search && !proximityActive) {
      queryBuilder = queryBuilder.select({ score: { $meta: 'textScore' } });
    }

    if (Object.keys(sortQuery).length > 0) {
      queryBuilder = queryBuilder.sort(sortQuery);
    }

    const gigs = await queryBuilder.skip(skip).limit(Number(limit));

    const responsePayload = {
      success: true,
      data: {
        gigs,
        pagination: {
          total,
          page:  Number(page),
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
