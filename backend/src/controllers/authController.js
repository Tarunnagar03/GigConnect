import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import sendEmail from '../utils/sendEmail.js';

// ─── Helper: Generate Tokens ──────────────────────────────────────
const generateTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
  const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d',
  });
  return { accessToken, refreshToken };
};

// ─── Helper: Set Cookie ───────────────────────────────────────────
const sendTokenCookie = (res, accessToken) => {
  res.cookie('gigconnect_token', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// ─── REGISTER ─────────────────────────────────────────────────────
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, category } = req.body;

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) return next(new AppError('Email already registered', 409));

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'client',
      ...(role === 'freelancer' && category && {
        freelancerProfile: { category },
      }),
    });

    const { accessToken, refreshToken } = generateTokens(user._id);

    // Save refresh token
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenCookie(res, accessToken);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        user,
        accessToken,
        profileScore: user.getProfileScore(),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and include password
    const user = await User.findOne({ email }).select('+password');
    if (!user) return next(new AppError('Invalid email or password', 401));

    if (!user.isActive) return next(new AppError('Account has been suspended', 403));

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return next(new AppError('Invalid email or password', 401));

    const { accessToken, refreshToken } = generateTokens(user._id);

    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenCookie(res, accessToken);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        accessToken,
        profileScore: user.getProfileScore(),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── LOGOUT ───────────────────────────────────────────────────────
export const logout = async (req, res, next) => {
  try {
    // Clear refresh token from DB
    await User.findByIdAndUpdate(req.user._id, { refreshToken: '' });

    res.clearCookie('gigconnect_token');
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

// ─── GET CURRENT USER ─────────────────────────────────────────────
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: { user, profileScore: user.getProfileScore() },
    });
  } catch (err) {
    next(err);
  }
};

// ─── FORGOT PASSWORD ─────────────────────────────────────────────
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return next(new AppError('Please provide your email', 400));

    const user = await User.findOne({ email });
    // Always respond OK — don't reveal whether email exists (security)
    if (!user) {
      return res.json({
        success: true,
        message: 'If that email exists, a reset link has been sent.',
      });
    }

    // Generate a random token
    const resetToken = crypto.randomBytes(32).toString('hex');
    // Hash it before storing (never store plain tokens in DB)
    user.passwordResetToken   = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    await sendEmail({
      to:      user.email,
      subject: 'GigConnect — Reset your password',
      html: `
        <div style="font-family:Inter,sans-serif;max-width:520px;margin:auto;padding:2rem;background:#0D0D14;color:#fff;border-radius:16px">
          <h2 style="color:#8B5CF6">Reset Your Password</h2>
          <p>Hi ${user.name},</p>
          <p>Click the button below to reset your password. This link expires in <strong>15 minutes</strong>.</p>
          <a href="${resetUrl}" style="display:inline-block;margin:1.5rem 0;padding:0.85rem 2rem;background:linear-gradient(135deg,#7C3AED,#06B6D4);color:#fff;border-radius:10px;text-decoration:none;font-weight:600">
            Reset Password
          </a>
          <p style="color:#888;font-size:0.85rem">If you didn't request this, ignore this email — your password won't change.</p>
        </div>
      `,
    });

    res.json({
      success: true,
      message: 'If that email exists, a reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
};

// ─── RESET PASSWORD ───────────────────────────────────────────────
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8)
      return next(new AppError('Password must be at least 8 characters', 400));

    // Hash the incoming token and look it up
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetToken:   hashedToken,
      passwordResetExpires: { $gt: Date.now() }, // must not be expired
    });

    if (!user) return next(new AppError('Reset link is invalid or has expired', 400));

    user.password             = password;
    user.passwordResetToken   = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Auto-login after reset{"name": "check", "arguments": {"filepath": "~/Documents/GigConnect/frontend/src/pages/client/CreateGig.jsx"}}
    const { accessToken, refreshToken } = generateTokens(user._id);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    sendTokenCookie(res, accessToken);
    res.json({
      success: true,
      message: 'Password reset successful',
      data: { user, accessToken },
    });
  } catch (err) {
    next(err);
  }
};

// ─── REFRESH TOKEN ────────────────────────────────────────────────
export const refreshAccessToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return next(new AppError('Refresh token required', 401));

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || user.refreshToken !== refreshToken)
      return next(new AppError('Invalid refresh token', 401));

    const { accessToken, refreshToken: newRefresh } = generateTokens(user._id);
    user.refreshToken = newRefresh;
    await user.save({ validateBeforeSave: false });

    sendTokenCookie(res, accessToken);
    res.json({ success: true, data: { accessToken } });
  } catch (err) {
    next(new AppError('Invalid or expired refresh token', 401));
  }
};
