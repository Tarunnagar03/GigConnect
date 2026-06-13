import mongoose from 'mongoose';

const MilestoneSchema = new mongoose.Schema(
  {
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Milestone title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Milestone amount is required'],
      min: [1, 'Amount must be at least ₹1'],
    },
    dueDate: {
      type: Date,
      default: null,
    },
    // pending -> funded -> submitted -> released -> disputed
    status: {
      type: String,
      enum: ['pending', 'funded', 'submitted', 'released', 'disputed'],
      default: 'pending',
    },
    workSubmission: {
      comment: { type: String, trim: true, default: '' },
      link: { type: String, trim: true, default: '' },
      submittedAt: { type: Date, default: null }
    },
    fundedAt: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

const Milestone = mongoose.model('Milestone', MilestoneSchema);
export default Milestone;
