import Wallet from '../models/Wallet.js';
import Milestone from '../models/Milestone.js';
import Transaction from '../models/Transaction.js';
import Gig from '../models/Gig.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// Helper: Generate Unique Invoice Number
const generateInvoiceNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `INV-${dateStr}-${rand}`;
};

// ─── GET OR CREATE WALLET ───────────────────────────────────────────
export const getWallet = async (req, res, next) => {
  try {
    let wallet = await Wallet.findOne({ userId: req.user._id });
    if (!wallet) {
      wallet = await Wallet.create({ userId: req.user._id, balance: 0, pendingBalance: 0 });
    }
    res.json({ success: true, data: { wallet } });
  } catch (err) {
    next(err);
  }
};

// ─── GET TRANSACTIONS ───────────────────────────────────────────────
export const getTransactions = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const transactions = await Transaction.find({
      $or: [{ senderId: userId }, { receiverId: userId }]
    })
      .populate('senderId', 'name email avatar')
      .populate('receiverId', 'name email avatar')
      .populate('gigId', 'title')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { transactions } });
  } catch (err) {
    next(err);
  }
};

// ─── DEPOSIT FUNDS (Client Add Funds) ──────────────────────────────
export const depositFunds = async (req, res, next) => {
  try {
    const { amount, paymentGateway } = req.body;
    if (!amount || Number(amount) < 100) {
      return next(new AppError('Minimum deposit amount is ₹100', 400));
    }

    let wallet = await Wallet.findOne({ userId: req.user._id });
    if (!wallet) {
      wallet = await Wallet.create({ userId: req.user._id, balance: 0, pendingBalance: 0 });
    }

    // Update wallet balance
    wallet.balance += Number(amount);
    await wallet.save();

    // Create deposit transaction record
    const transaction = await Transaction.create({
      receiverId: req.user._id,
      amount: Number(amount),
      type: 'deposit',
      status: 'success',
      paymentGateway: paymentGateway || 'stripe',
      gatewayPaymentId: `ch_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
      invoiceNumber: generateInvoiceNumber()
    });

    res.json({
      success: true,
      message: `Successfully deposited ₹${amount} to your wallet!`,
      data: { wallet, transaction }
    });
  } catch (err) {
    next(err);
  }
};

// ─── WITHDRAW FUNDS (Freelancer Payout) ────────────────────────────
export const withdrawFunds = async (req, res, next) => {
  try {
    const { amount, bankName, accountNumber } = req.body;
    if (!amount || Number(amount) < 100) {
      return next(new AppError('Minimum withdrawal amount is ₹100', 400));
    }
    if (!bankName || !accountNumber) {
      return next(new AppError('Bank details are required for withdrawal', 400));
    }

    let wallet = await Wallet.findOne({ userId: req.user._id });
    if (!wallet || wallet.balance < Number(amount)) {
      return next(new AppError('Insufficient wallet balance for withdrawal', 400));
    }

    // Deduct from wallet balance
    wallet.balance -= Number(amount);
    await wallet.save();

    // Create withdrawal transaction record
    const transaction = await Transaction.create({
      senderId: req.user._id,
      amount: Number(amount),
      type: 'withdrawal',
      status: 'success',
      paymentGateway: 'wallet',
      gatewayPaymentId: `tx_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
      invoiceNumber: generateInvoiceNumber()
    });

    res.json({
      success: true,
      message: `Successfully withdrew ₹${amount} to your bank account!`,
      data: { wallet, transaction }
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET MILESTONES FOR A GIG ──────────────────────────────────────
export const getGigMilestones = async (req, res, next) => {
  try {
    const { gigId } = req.params;
    const milestones = await Milestone.find({ gigId }).sort({ createdAt: 1 });
    res.json({ success: true, data: { milestones } });
  } catch (err) {
    next(err);
  }
};

// ─── FUND A MILESTONE (Client locks money in escrow) ────────────────
export const fundMilestone = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { useWalletBalance } = req.body; // true = pay via wallet, false = direct simulated checkout

    const milestone = await Milestone.findById(id);
    if (!milestone) return next(new AppError('Milestone not found', 404));

    const gig = await Gig.findById(milestone.gigId);
    if (!gig) return next(new AppError('Associated gig not found', 404));

    // Verify ownership
    if (gig.clientId.toString() !== req.user._id.toString()) {
      return next(new AppError('Only the client can fund this milestone', 403));
    }

    if (milestone.status !== 'pending') {
      return next(new AppError('Milestone is already funded or completed', 400));
    }

    const freelancerId = gig.assignedFreelancerId;
    if (!freelancerId) return next(new AppError('No freelancer assigned to this gig yet', 400));

    if (useWalletBalance) {
      // Find client's wallet
      const clientWallet = await Wallet.findOne({ userId: req.user._id });
      if (!clientWallet || clientWallet.balance < milestone.amount) {
        return next(new AppError('Insufficient wallet balance. Please add funds first.', 400));
      }
      // Deduct from client's withdrawable balance
      clientWallet.balance -= milestone.amount;
      await clientWallet.save();
    }

    // Set status to funded
    milestone.status = 'funded';
    milestone.fundedAt = new Date();
    await milestone.save();

    // Increment freelancer's pending balance (escrow)
    let freelancerWallet = await Wallet.findOne({ userId: freelancerId });
    if (!freelancerWallet) {
      freelancerWallet = await Wallet.create({ userId: freelancerId, balance: 0, pendingBalance: 0 });
    }
    freelancerWallet.pendingBalance += milestone.amount;
    await freelancerWallet.save();

    // Log transaction
    const transaction = await Transaction.create({
      senderId: req.user._id,
      receiverId: freelancerId,
      gigId: gig._id,
      milestoneId: milestone._id,
      amount: milestone.amount,
      type: 'milestone_fund',
      status: 'success',
      paymentGateway: useWalletBalance ? 'wallet' : 'stripe',
      gatewayPaymentId: useWalletBalance ? '' : `ch_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
      invoiceNumber: generateInvoiceNumber()
    });

    res.json({
      success: true,
      message: `Milestone "${milestone.title}" has been funded and escrow is secured!`,
      data: { milestone, transaction }
    });
  } catch (err) {
    next(err);
  }
};

// ─── SUBMIT MILESTONE WORK (Freelancer submits deliverables) ────────
export const submitMilestoneWork = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { comment, link } = req.body;

    const milestone = await Milestone.findById(id);
    if (!milestone) return next(new AppError('Milestone not found', 404));

    const gig = await Gig.findById(milestone.gigId);
    if (!gig) return next(new AppError('Gig not found', 404));

    // Verify freelancer identity
    if (gig.assignedFreelancerId?.toString() !== req.user._id.toString()) {
      return next(new AppError('Only the assigned freelancer can submit work', 403));
    }

    if (milestone.status !== 'funded' && milestone.status !== 'submitted') {
      return next(new AppError('Milestone must be funded before work can be submitted', 400));
    }

    if (!comment || comment.trim().length < 10) {
      return next(new AppError('Submission comment must be at least 10 characters', 400));
    }

    // Save submission details
    milestone.workSubmission = {
      comment: comment.trim(),
      link: link ? link.trim() : '',
      submittedAt: new Date()
    };
    milestone.status = 'submitted';
    await milestone.save();

    res.json({
      success: true,
      message: 'Work submitted successfully for review!',
      data: { milestone }
    });
  } catch (err) {
    next(err);
  }
};

// ─── RELEASE MILESTONE PAYMENT (Client approves work) ───────────────
export const releaseMilestonePayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const milestone = await Milestone.findById(id);
    if (!milestone) return next(new AppError('Milestone not found', 404));

    const gig = await Gig.findById(milestone.gigId);
    if (!gig) return next(new AppError('Gig not found', 404));

    // Verify client identity
    if (gig.clientId.toString() !== req.user._id.toString()) {
      return next(new AppError('Only the client can release milestone payments', 403));
    }

    if (milestone.status !== 'funded' && milestone.status !== 'submitted') {
      return next(new AppError('Only funded or submitted milestones can be released', 400));
    }

    const freelancerId = gig.assignedFreelancerId;
    if (!freelancerId) return next(new AppError('No freelancer assigned to this gig', 400));

    // Deduct from freelancer's pending balance (escrow)
    let freelancerWallet = await Wallet.findOne({ userId: freelancerId });
    if (!freelancerWallet) {
      freelancerWallet = await Wallet.create({ userId: freelancerId, balance: 0, pendingBalance: 0 });
    }
    // Safeguard pending balance subtraction
    freelancerWallet.pendingBalance = Math.max(0, freelancerWallet.pendingBalance - milestone.amount);

    // Calculate commission (10% fee)
    const commissionPercent = Number(process.env.PLATFORM_COMMISSION_PERCENT) || 10;
    const commissionAmount = Math.round((milestone.amount * (commissionPercent / 100)) * 100) / 100;
    const earningsNet = milestone.amount - commissionAmount;

    // Add net earnings to freelancer withdrawable balance
    freelancerWallet.balance += earningsNet;
    await freelancerWallet.save();

    // Set status to released
    milestone.status = 'released';
    milestone.releasedAt = new Date();
    await milestone.save();

    // Log transaction
    const transaction = await Transaction.create({
      senderId: req.user._id,
      receiverId: freelancerId,
      gigId: gig._id,
      milestoneId: milestone._id,
      amount: milestone.amount,
      commissionAmount: commissionAmount,
      type: 'milestone_release',
      status: 'success',
      paymentGateway: 'wallet',
      invoiceNumber: generateInvoiceNumber()
    });

    // Increment client spent & freelancer earnings
    await User.findByIdAndUpdate(gig.clientId, {
      $inc: { 'clientProfile.totalSpent': milestone.amount }
    });

    // Check if ALL milestones for this gig are released
    const remainingUnreleased = await Milestone.countDocuments({
      gigId: gig._id,
      status: { $ne: 'released' }
    });

    let gigCompleted = false;
    if (remainingUnreleased === 0) {
      gig.status = 'completed';
      gig.completedAt = new Date();
      await gig.save();
      gigCompleted = true;
    }

    res.json({
      success: true,
      message: gigCompleted 
        ? `Payment released! This project is now 100% completed! 🎉`
        : `Milestone payment released successfully!`,
      data: { milestone, transaction, gigCompleted }
    });
  } catch (err) {
    next(err);
  }
};

// ─── DISPUTE MILESTONE (Client or freelancer flags dispute) ──────────
export const disputeMilestone = async (req, res, next) => {
  try {
    const { id } = req.params;
    const milestone = await Milestone.findById(id);
    if (!milestone) return next(new AppError('Milestone not found', 404));

    const gig = await Gig.findById(milestone.gigId);
    if (!gig) return next(new AppError('Gig not found', 404));

    // Verify user is either client or freelancer
    const isClient = gig.clientId.toString() === req.user._id.toString();
    const isFreelancer = gig.assignedFreelancerId?.toString() === req.user._id.toString();
    if (!isClient && !isFreelancer) {
      return next(new AppError('You are not authorized to dispute this milestone', 403));
    }

    if (milestone.status !== 'funded' && milestone.status !== 'submitted') {
      return next(new AppError('Only funded milestones can be disputed', 400));
    }

    milestone.status = 'disputed';
    await milestone.save();

    res.json({
      success: true,
      message: 'Milestone marked as Disputed. Admin mediation has been requested.',
      data: { milestone }
    });
  } catch (err) {
    next(err);
  }
};
