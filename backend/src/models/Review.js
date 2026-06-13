import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema(
  {
    // ─── Relationships ───────────────────────────────────────────
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: [true, 'Gig ID is required'],
      index: true,
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reviewer ID is required'],
    },
    revieweeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reviewee ID is required'],
      index: true,
    },

    // ─── Role context ────────────────────────────────────────────
    // who wrote it: client reviewing freelancer, or vice versa
    role: {
      type: String,
      enum: ['client_to_freelancer', 'freelancer_to_client'],
      required: true,
    },

    // ─── Ratings ─────────────────────────────────────────────────
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    breakdown: {
      communication: { type: Number, min: 1, max: 5, default: 5 },
      quality:       { type: Number, min: 1, max: 5, default: 5 },
      timeliness:    { type: Number, min: 1, max: 5, default: 5 },
    },

    // ─── Review Content ──────────────────────────────────────────
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      minlength: [10, 'Review must be at least 10 characters'],
      maxlength: [1000, 'Review cannot exceed 1000 characters'],
    },

    // ─── Blind reveal: only visible after both parties review ────
    isVisible: {
      type: Boolean,
      default: false,
    },

    // ─── Moderation ──────────────────────────────────────────────
    isFlagged: {
      type: Boolean,
      default: false,
    },
    flagReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// One review per reviewer per gig
ReviewSchema.index({ gigId: 1, reviewerId: 1 }, { unique: true });

const Review = mongoose.model('Review', ReviewSchema);
export default Review;
