import express from 'express';
import jwt from 'jsonwebtoken';
import {
  register, login, logout, getMe, refreshAccessToken,
  forgotPassword, resetPassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import User from '../models/User.js';

const router = express.Router();

// ─── Public routes ────────────────────────────────────────────────
router.post('/register',              register);
router.post('/login',                 login);
router.post('/refresh',               refreshAccessToken);
router.post('/forgot-password',       forgotPassword);
router.post('/reset-password/:token', resetPassword);

// ─── GET /me — optional auth (guests get { user: null }) ─────────
router.get('/me', async (req, res) => {
  // Accept token from httpOnly cookie OR Authorization header
  let token = req.cookies?.gigconnect_token;
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.json({ success: true, data: { user: null } });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id);
    if (!user) return res.json({ success: true, data: { user: null } });
    return res.json({ success: true, data: { user, profileScore: user.getProfileScore() } });
  } catch {
    // Expired / tampered token → treat as guest
    return res.json({ success: true, data: { user: null } });
  }
});

// ─── Protected routes ─────────────────────────────────────────────
router.post('/logout', protect, logout);

export default router;
