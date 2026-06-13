import express from 'express';
import {
  createGig,
  getGig,
  updateGig,
  deleteGig,
  getMyGigs,
  getAllGigs,
} from '../controllers/gigController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

// ─── Static protected routes FIRST (must be before /:id) ─────────
router.get('/mine',     protect, restrictTo('client'), getMyGigs);  // Client's own gigs
router.post('/',        protect, restrictTo('client'), createGig);  // Create gig

// ─── Public routes ────────────────────────────────────────────────
router.get('/',     getAllGigs); // Browse all active gigs
router.get('/:id',  getGig);    // Single gig detail

// ─── Param-based protected routes ────────────────────────────────
router.put('/:id',      protect, restrictTo('client'), updateGig);  // Update gig
router.delete('/:id',   protect, restrictTo('client'), deleteGig);  // Cancel gig

export default router;
