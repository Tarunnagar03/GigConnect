import mongoose from 'mongoose';

const GigSchema = new mongoose.Schema(
  {
    // ─── Ownership ───────────────────────────────────────────────
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Client ID is required'],
      index: true,
    },

    // ─── Core Info ───────────────────────────────────────────────
    title: {
      type: String,
      required: [true, 'Gig title is required'],
      trim: true,
      minlength: [10, 'Title must be at least 10 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Gig description is required'],
      trim: true,
      minlength: [30, 'Description must be at least 30 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Technology',
        'Design',
        'Writing',
        'Marketing',
        'Finance',
        'Education',
        'Photography',
        'Video',
        'Music',
        'Translation',
        'Legal',
        'Other',
      ],
    },

    // ─── Skills Required ─────────────────────────────────────────
    skills: {
      type: [String],
      default: [],
    },

    // ─── Budget ──────────────────────────────────────────────────
    budget: {
      type: {
        type: String,
        enum: ['fixed', 'hourly'],
        default: 'fixed',
      },
      minAmount: {
        type: Number,
        required: [true, 'Minimum budget is required'],
        min: [1, 'Budget must be at least ₹1'],
      },
      maxAmount: {
        type: Number,
        required: [true, 'Maximum budget is required'],
      },
      currency: {
        type: String,
        default: 'INR',
      },
    },

    // ─── Timeline ────────────────────────────────────────────────
    deadline: {
      type: Date,
      default: null,
    },

    // ─── Deliverables ────────────────────────────────────────────
    deliverables: {
      type: [String],
      default: [],
    },

    // ─── Location (GeoJSON for future hyperlocal search) ─────────
    location: {
      city:  { type: String, default: '' },
      state: { type: String, default: '' },
      country: { type: String, default: 'India' },
      coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
      },
    },

    // ─── Status Lifecycle ────────────────────────────────────────
    // draft → active → in_progress → completed | cancelled
    status: {
      type: String,
      enum: ['draft', 'active', 'in_progress', 'completed', 'cancelled'],
      default: 'draft',
    },

    // ─── Attachments (URLs, stored via Cloudinary later) ─────────
    attachments: {
      type: [String],
      default: [],
    },

    // ─── Analytics (populated by future steps) ───────────────────
    viewCount:        { type: Number, default: 0 },
    applicationCount: { type: Number, default: 0 },

    // ─── Assigned Freelancer (set in Step 5 — Contracts) ─────────
    assignedFreelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // ─── Completion (for Reviews unlock) ─────────────────────────
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // createdAt + updatedAt
  }
);

// ─── Indexes ─────────────────────────────────────────────────────
// Geospatial index for Step 3 proximity search — ready now
GigSchema.index({ 'location.coordinates': '2dsphere' });

// Compound indexes for common filter queries
GigSchema.index({ status: 1, clientId: 1 });
GigSchema.index({ category: 1, status: 1 });
GigSchema.index({ skills: 1 });
GigSchema.index({ 'budget.minAmount': 1, 'budget.maxAmount': 1 });
GigSchema.index({ createdAt: -1 });

// Text index for search functionality
GigSchema.index({
  title: 'text',
  description: 'text'
});

// ─── Virtual: formatted budget label ─────────────────────────────
GigSchema.virtual('budgetLabel').get(function () {
  if (!this.budget) return '';
  const { type, minAmount, maxAmount, currency } = this.budget;
  if (minAmount == null || maxAmount == null) return '';
  const symbol = currency === 'INR' ? '₹' : '$';
  if (minAmount === maxAmount) return `${symbol}${maxAmount.toLocaleString()}${type === 'hourly' ? '/hr' : ''}`;
  return `${symbol}${minAmount.toLocaleString()} – ${symbol}${maxAmount.toLocaleString()}${type === 'hourly' ? '/hr' : ''}`;
});

GigSchema.set('toJSON', { virtuals: true });
GigSchema.set('toObject', { virtuals: true });

const Gig = mongoose.model('Gig', GigSchema);
export default Gig;
