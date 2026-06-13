import express from 'express';
import {
  applyToGig,
  getGigApplications,
  getMyApplications,
  getClientApplications,
  updateApplicationStatus,
} from '../controllers/applicationController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

// All application routes require authentication
router.use(protect);

// Freelancer routes
router.post('/gig/:gigId', restrictTo('freelancer'), applyToGig);
router.get('/mine',        restrictTo('freelancer'), getMyApplications);

// Client routes
router.get('/client',      restrictTo('client'), getClientApplications); // all proposals received
router.get('/gig/:gigId',  restrictTo('client'), getGigApplications);
router.put('/:id/status',  restrictTo('client'), updateApplicationStatus);

export default router;
