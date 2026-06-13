import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  submitReview,
  getUserReviews,
  getGigReviews,
  flagReview,
  canReview,
  markGigCompleted,
} from '../controllers/reviewController.js';

const router = express.Router();

router.use(protect);

// Check eligibility
router.get('/can-review/:gigId', canReview);

// Submit review
router.post('/', submitReview);

// Get reviews for a user profile
router.get('/user/:userId', getUserReviews);

// Get reviews for a gig
router.get('/gig/:gigId', getGigReviews);

// Flag a review
router.put('/:id/flag', flagReview);

// Mark gig as completed (unlocks review)
router.put('/gig/:gigId/complete', markGigCompleted);

export default router;
