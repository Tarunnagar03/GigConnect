import Review from '../models/Review.js';
import Gig from '../models/Gig.js';
import User from '../models/User.js';
import Application from '../models/Application.js';
import AppError from '../utils/AppError.js';

// ─── Helper: Recalculate and update user average rating ──────────────
const updateUserRating = async (userId) => {
  const reviews = await Review.find({ revieweeId: userId, isVisible: true });
  if (reviews.length === 0) {
    await User.findByIdAndUpdate(userId, { 'rating.average': 0, 'rating.count': 0 });
    return;
  }
  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  await User.findByIdAndUpdate(userId, {
    'rating.average': Math.round(avg * 10) / 10,
    'rating.count': reviews.length,
  });
};

// ─── Helper: Reveal both reviews if both parties have submitted ───────
const tryRevealReviews = async (gigId) => {
  const reviews = await Review.find({ gigId });
  if (reviews.length >= 2) {
    // Both parties reviewed — make all visible
    await Review.updateMany({ gigId }, { isVisible: true });
    // Recalculate ratings for all reviewees of this gig
    for (const review of reviews) {
      await updateUserRating(review.revieweeId);
    }
  }
};

// ─── CHECK IF USER CAN REVIEW ────────────────────────────────────────
export const canReview = async (req, res, next) => {
  try {
    const { gigId } = req.params;
    const userId = req.user._id;

    const gig = await Gig.findById(gigId);
    if (!gig) return next(new AppError('Gig not found', 404));

    if (gig.status !== 'completed') {
      return res.json({ success: true, data: { canReview: false, reason: 'Gig is not completed' } });
    }

    // Check 7-day window
    if (gig.completedAt) {
      const daysSinceCompletion = (Date.now() - new Date(gig.completedAt)) / (1000 * 60 * 60 * 24);
      if (daysSinceCompletion > 7) {
        return res.json({ success: true, data: { canReview: false, reason: 'Review window has expired (7 days)' } });
      }
    }

    // Check if user is part of this gig (client or accepted freelancer)
    const isClient = gig.clientId.toString() === userId.toString();
    const application = await Application.findOne({ gigId, freelancerId: userId, status: 'accepted' });
    const isFreelancer = !!application;

    if (!isClient && !isFreelancer) {
      return res.json({ success: true, data: { canReview: false, reason: 'Not part of this gig' } });
    }

    // Check if already reviewed
    const existingReview = await Review.findOne({ gigId, reviewerId: userId });
    if (existingReview) {
      return res.json({ success: true, data: { canReview: false, reason: 'Already reviewed', alreadyReviewed: true } });
    }

    // Find reviewee
    let revieweeId;
    if (isClient) {
      revieweeId = application ? application.freelancerId : gig.assignedFreelancerId;
    } else {
      revieweeId = gig.clientId;
    }

    return res.json({
      success: true,
      data: {
        canReview: true,
        isClient,
        revieweeId,
        gigTitle: gig.title,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── SUBMIT REVIEW ───────────────────────────────────────────────────
export const submitReview = async (req, res, next) => {
  try {
    const { gigId, rating, breakdown, comment } = req.body;
    const reviewerId = req.user._id;

    if (!gigId || !rating || !comment) {
      return next(new AppError('gigId, rating and comment are required', 400));
    }

    const gig = await Gig.findById(gigId);
    if (!gig) return next(new AppError('Gig not found', 404));
    if (gig.status !== 'completed') return next(new AppError('Can only review completed gigs', 400));

    // Check 7-day window
    if (gig.completedAt) {
      const daysSinceCompletion = (Date.now() - new Date(gig.completedAt)) / (1000 * 60 * 60 * 24);
      if (daysSinceCompletion > 7) return next(new AppError('Review window expired (7 days after completion)', 400));
    }

    // Determine role and reviewee
    const isClient = gig.clientId.toString() === reviewerId.toString();
    const application = await Application.findOne({ gigId, freelancerId: reviewerId, status: 'accepted' });
    const isFreelancer = !!application;

    if (!isClient && !isFreelancer) return next(new AppError('You are not part of this gig', 403));

    let revieweeId, role;
    if (isClient) {
      // Find the accepted freelancer
      const acceptedApp = await Application.findOne({ gigId, status: 'accepted' });
      if (!acceptedApp) return next(new AppError('No accepted freelancer found for this gig', 400));
      revieweeId = acceptedApp.freelancerId;
      role = 'client_to_freelancer';
    } else {
      revieweeId = gig.clientId;
      role = 'freelancer_to_client';
    }

    const review = await Review.create({
      gigId,
      reviewerId,
      revieweeId,
      role,
      rating,
      breakdown: breakdown || { communication: 5, quality: 5, timeliness: 5 },
      comment,
      isVisible: false, // Hidden until both review (blind reveal)
    });

    // Check if other party already reviewed — if so, reveal both
    await tryRevealReviews(gigId);

    const populatedReview = await Review.findById(review._id)
      .populate('reviewerId', 'name avatar role')
      .populate('revieweeId', 'name avatar role')
      .populate('gigId', 'title');

    res.status(201).json({ success: true, data: { review: populatedReview } });
  } catch (err) {
    if (err.code === 11000) return next(new AppError('You have already submitted a review for this gig', 400));
    next(err);
  }
};

// ─── GET REVIEWS FOR A USER ──────────────────────────────────────────
export const getUserReviews = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const reviews = await Review.find({ revieweeId: userId, isVisible: true })
      .populate('reviewerId', 'name avatar role')
      .populate('gigId', 'title')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { reviews } });
  } catch (err) {
    next(err);
  }
};

// ─── GET REVIEWS FOR A GIG ───────────────────────────────────────────
export const getGigReviews = async (req, res, next) => {
  try {
    const { gigId } = req.params;
    const reviews = await Review.find({ gigId, isVisible: true })
      .populate('reviewerId', 'name avatar role')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { reviews } });
  } catch (err) {
    next(err);
  }
};

// ─── FLAG A REVIEW ───────────────────────────────────────────────────
export const flagReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const review = await Review.findById(id);
    if (!review) return next(new AppError('Review not found', 404));

    review.isFlagged = true;
    review.flagReason = reason || 'No reason provided';
    await review.save();

    res.json({ success: true, message: 'Review flagged for moderation' });
  } catch (err) {
    next(err);
  }
};

// ─── MARK GIG AS COMPLETED ───────────────────────────────────────────
// (Client action — unlocks the review window)
export const markGigCompleted = async (req, res, next) => {
  try {
    const { gigId } = req.params;
    const gig = await Gig.findById(gigId);

    if (!gig) return next(new AppError('Gig not found', 404));
    if (gig.clientId.toString() !== req.user._id.toString()) {
      return next(new AppError('Only the client can mark a gig as completed', 403));
    }
    if (gig.status === 'completed') {
      return next(new AppError('Gig is already completed', 400));
    }

    gig.status = 'completed';
    gig.completedAt = new Date();
    await gig.save();

    res.json({ success: true, data: { gig }, message: 'Gig marked as completed! Both parties can now leave reviews.' });
  } catch (err) {
    next(err);
  }
};
