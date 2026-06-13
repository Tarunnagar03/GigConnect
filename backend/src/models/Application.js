import mongoose from 'mongoose';

const ApplicationSchema = new mongoose.Schema(
  {
    // ─── Relationships ───────────────────────────────────────────
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: [true, 'Gig ID is required'],
      index: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Freelancer ID is required'],
      index: true,
    },

    // ─── Bid Details ──────────────────────────────────────────────
    coverLetter: {
      type: String,
      required: [true, 'Cover letter is required'],
      trim: true,
      minlength: [30, 'Cover letter must be at least 30 characters'],
      maxlength: [2000, 'Cover letter cannot exceed 2000 characters'],
    },
    bidAmount: {
      type: Number,
      required: [true, 'Bid amount is required'],
      min: [1, 'Bid amount must be at least ₹1'],
    },
    estimatedDuration: {
      type: String,
      required: [true, 'Estimated duration is required'],
      trim: true,
    },

    // ─── Status ───────────────────────────────────────────────────
    // pending → in_review → accepted | rejected
    status: {
      type: String,
      enum: ['pending', 'in_review', 'accepted', 'rejected'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate proposals from same freelancer to same gig
ApplicationSchema.index({ gigId: 1, freelancerId: 1 }, { unique: true });

const Application = mongoose.model('Application', ApplicationSchema);
export default Application;
