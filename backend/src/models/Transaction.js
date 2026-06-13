import mongoose from 'mongoose';

const TransactionSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for external deposit or platform withdrawal
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for withdrawal or deposit
    },
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      default: null,
    },
    milestoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Milestone',
      default: null,
    },
    amount: {
      type: Number,
      required: true,
    },
    commissionAmount: {
      type: Number,
      default: 0,
    },
    // deposit | milestone_fund | milestone_release | withdrawal | refund
    type: {
      type: String,
      enum: ['deposit', 'milestone_fund', 'milestone_release', 'withdrawal', 'refund'],
      required: true,
    },
    // pending | success | failed
    status: {
      type: String,
      enum: ['pending', 'success', 'failed'],
      default: 'success',
    },
    paymentGateway: {
      type: String,
      enum: ['stripe', 'razorpay', 'wallet'],
      default: 'wallet',
    },
    gatewayPaymentId: {
      type: String,
      default: '',
    },
    invoiceNumber: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Transaction = mongoose.model('Transaction', TransactionSchema);
export default Transaction;
