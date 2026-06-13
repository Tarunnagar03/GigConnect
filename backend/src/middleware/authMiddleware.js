import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// ─── Protect — Must be logged in ─────────────────────────────────
export const protect = async (req, res, next) => {
  try {
    // 1. Get token from cookie or Authorization header
    let token = req.cookies?.gigconnect_token;
    if (!token && req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) return next(new AppError('Please log in to access this resource', 401));

    // 2. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Find user
    const user = await User.findById(decoded.id);
    if (!user)       return next(new AppError('User no longer exists', 401));
    if (!user.isActive) return next(new AppError('Account suspended', 403));

    req.user = user;
    next();
  } catch (err) {
    return next(new AppError('Invalid or expired token — please log in again', 401));
  }
};

// ─── Restrict — Role-based access control ────────────────────────
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission for this action', 403));
    }
    next();
  };
};
