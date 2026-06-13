import Application from '../models/Application.js';
import Gig from '../models/Gig.js';
import User from '../models/User.js';
import Milestone from '../models/Milestone.js';
import AppError from '../utils/AppError.js';
import { clearCacheByPrefix } from '../utils/cache.js';

// ─── APPLY TO GIG ────────────────────────────────────────────────
export const applyToGig = async (req, res, next) => {
  try {
    const { gigId } = req.params;
    const { coverLetter, bidAmount, estimatedDuration } = req.body;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      return next(new AppError('Gig not found', 404));
    }

    // A client cannot apply to their own gig
    if (gig.clientId.toString() === req.user._id.toString()) {
      return next(new AppError('You cannot apply to your own gig', 400));
    }

    // Only allow applications to active gigs
    if (gig.status !== 'active') {
      return next(new AppError('This gig is not accepting applications', 400));
    }

    // Validate inputs
    if (!coverLetter || coverLetter.trim().length < 30) {
      return next(new AppError('Cover letter must be at least 30 characters', 400));
    }
    if (!bidAmount || Number(bidAmount) < 1) {
      return next(new AppError('Bid amount must be at least ₹1', 400));
    }
    if (!estimatedDuration) {
      return next(new AppError('Estimated duration is required', 400));
    }

    // Create application
    try {
      const application = await Application.create({
        gigId,
        freelancerId: req.user._id,
        coverLetter: coverLetter.trim(),
        bidAmount,
        estimatedDuration: estimatedDuration.trim(),
      });

      // Increment application counter on the gig
      gig.applicationCount = (gig.applicationCount || 0) + 1;
      await gig.save();

      res.status(201).json({
        success: true,
        message: 'Application submitted successfully!',
        data: { application },
      });
    } catch (err) {
      // Check for duplicate key error (code 11000)
      if (err.code === 11000) {
        return next(new AppError('You have already applied to this gig', 400));
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
};

// ─── GET GIG APPLICATIONS (Client Owner Only) ───────────────────
export const getGigApplications = async (req, res, next) => {
  try {
    const { gigId } = req.params;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      return next(new AppError('Gig not found', 404));
    }

    // Verify ownership
    if (gig.clientId.toString() !== req.user._id.toString()) {
      return next(new AppError('You are not authorized to view applications for this gig', 403));
    }

    const applications = await Application.find({ gigId })
      .populate('freelancerId', 'name email phone avatar rating freelancerProfile')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { applications },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET MY APPLICATIONS (Freelancer Only) ──────────────────────
export const getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ freelancerId: req.user._id })
      .populate({
        path: 'gigId',
        select: 'title budget status deadline clientId',
        populate: {
          path: 'clientId',
          select: 'name avatar location clientProfile',
        },
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { applications },
    });
  } catch (err) {
    next(err);
  }
};

// ─── UPDATE APPLICATION STATUS (Client Owner Only) ──────────────
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'accepted' or 'rejected'

    if (!['accepted', 'rejected'].includes(status)) {
      return next(new AppError('Invalid status update. Must be accepted or rejected.', 400));
    }

    const application = await Application.findById(id);
    if (!application) {
      return next(new AppError('Application not found', 404));
    }

    const gig = await Gig.findById(application.gigId);
    if (!gig) {
      return next(new AppError('Associated gig not found', 404));
    }

    // Verify ownership
    if (gig.clientId.toString() !== req.user._id.toString()) {
      return next(new AppError('You are not authorized to update proposals for this gig', 403));
    }

    // If accepting, set freelancer as hired on the gig and auto-reject others
    if (status === 'accepted') {
      if (gig.status !== 'active') {
        return next(new AppError('This gig is no longer active for hiring', 400));
      }

      application.status = 'accepted';
      await application.save();

      gig.assignedFreelancerId = application.freelancerId;
      gig.status = 'in_progress';
      await gig.save();

      // Reject all other applications for this gig
      await Application.updateMany(
        { gigId: gig._id, _id: { $ne: application._id } },
        { status: 'rejected' }
      );

      // Create Milestones (either custom list or single default)
      const bidAmount = application.bidAmount;
      const milestonesInput = req.body.milestones;
      if (milestonesInput && Array.isArray(milestonesInput) && milestonesInput.length > 0) {
        const totalAmount = milestonesInput.reduce((sum, m) => sum + Number(m.amount), 0);
        if (totalAmount !== bidAmount) {
          return next(new AppError(`Total milestone amount (₹${totalAmount}) must match the proposal bid amount (₹${bidAmount})`, 400));
        }
        for (const m of milestonesInput) {
          await Milestone.create({
            gigId: gig._id,
            title: m.title.trim(),
            description: m.description ? m.description.trim() : '',
            amount: Number(m.amount),
            dueDate: m.dueDate || null,
            status: 'pending',
          });
        }
      } else {
        await Milestone.create({
          gigId: gig._id,
          title: `Project Completion: ${gig.title}`,
          description: `Full project delivery for "${gig.title}" as agreed.`,
          amount: bidAmount,
          status: 'pending',
        });
      }
    } else {
      application.status = 'rejected';
      await application.save();
    }

    // Invalidate search cache (hiring event changes gig status and visibility)
    clearCacheByPrefix('gigs:query:').catch(err => console.error('Cache clear error:', err));

    res.json({
      success: true,
      message: `Proposal status updated to ${status}.`,
      data: { application },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET ALL CLIENT APPLICATIONS (across all gigs) ───────────────
export const getClientApplications = async (req, res, next) => {
  try {
    const clientGigs = await Gig.find({ clientId: req.user._id }).select('_id');
    const gigIds = clientGigs.map(g => g._id);

    const applications = await Application.find({ gigId: { $in: gigIds } })
      .populate('freelancerId', 'name email avatar rating freelancerProfile')
      .populate('gigId', 'title budget status deadline')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      data: { applications },
    });
  } catch (err) {
    next(err);
  }
};
