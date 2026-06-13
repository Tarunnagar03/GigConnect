import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getWallet,
  getTransactions,
  depositFunds,
  withdrawFunds,
  getGigMilestones,
  fundMilestone,
  submitMilestoneWork,
  releaseMilestonePayment,
  disputeMilestone
} from '../controllers/paymentController.js';

const router = express.Router();

// Apply auth protection middleware to all payment routes
router.use(protect);

// Wallet management endpoints
router.get('/wallet', getWallet);
router.get('/transactions', getTransactions);
router.post('/wallet/deposit', depositFunds);
router.post('/wallet/withdraw', withdrawFunds);

// Milestone & Escrow lifecycle endpoints
router.get('/milestones/gig/:gigId', getGigMilestones);
router.post('/milestones/:id/fund', fundMilestone);
router.post('/milestones/:id/submit', submitMilestoneWork);
router.post('/milestones/:id/release', releaseMilestonePayment);
router.post('/milestones/:id/dispute', disputeMilestone);

export default router;
