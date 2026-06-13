import express from 'express';
import multer from 'multer';
import path from 'path';
import {
  getProfile,
  updateProfile,
  uploadAvatar,
  addPortfolioItem,
  deletePortfolioItem,
  getFreelancers,
} from '../controllers/profileController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

// Configure upload limits and file filter
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  },
});

// Public
router.get('/freelancers',      getFreelancers);
router.get('/:id',              getProfile);

// Protected — must be logged in
router.put('/me',               protect, updateProfile);
router.post('/me/avatar',       protect, upload.single('avatar'), uploadAvatar);
router.post('/me/portfolio',    protect, addPortfolioItem);
router.delete('/me/portfolio/:itemId', protect, deletePortfolioItem);

export default router;
