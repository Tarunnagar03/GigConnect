import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import connectDB from './src/config/db.js';
import authRoutes    from './src/routes/authRoutes.js';
import profileRoutes from './src/routes/profileRoutes.js';
import gigRoutes     from './src/routes/gigRoutes.js';
import applicationRoutes from './src/routes/applicationRoutes.js';
import savedSearchRoutes from './src/routes/savedSearchRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';
import reviewRoutes from './src/routes/reviewRoutes.js';
import paymentRoutes from './src/routes/paymentRoutes.js';
import jwt from 'jsonwebtoken';
import { startMeetingReminderScheduler } from './src/utils/meetingReminder.js';

// Load environment variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();
const server = http.createServer(app);

// ─── Socket.IO Setup ──────────────────────────────────────────────
export const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
});

// Middleware for socket authentication
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error: Token missing'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded; // attach user to socket
    next();
  } catch (err) {
    next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id} (User: ${socket.user.id})`);

  // User joins their personal room to receive notifications
  socket.join(socket.user.id);

  socket.on('join_chat', (conversationId) => {
    socket.join(conversationId);
  });

  socket.on('leave_chat', (conversationId) => {
    socket.leave(conversationId);
  });

  socket.on('typing', ({ conversationId, isTyping }) => {
    socket.to(conversationId).emit('typing', {
      userId: socket.user.id,
      isTyping,
    });
  });

  socket.on('disconnect', () => {
    console.log(`🔴 Socket disconnected: ${socket.id}`);
  });
});


// ─── Security Middleware ──────────────────────────────────────────
app.use(helmet());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                  // limit each IP to 100 requests per window
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ─── Core Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.CLIENT_URL
    : true, // allow any origin in development (covers VS Code port-forward, ngrok, LAN)
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use('/uploads', express.static('uploads'));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ─── API Routes ───────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: '🚀 GigConnect API is running',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth',     authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/gigs',     gigRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/saved-searches', savedSearchRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
});

// ─── Global Error Handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  // Only log stack traces for unexpected server errors (5xx)
  // 4xx errors (401, 403, 404) are expected client errors — just log a short warning
  if (statusCode >= 500) {
    console.error('💥 Server Error:', err.stack);
  } else {
    console.warn(`⚠️  ${statusCode} ${err.message} — ${req.method} ${req.originalUrl}`);
  }
  res.status(statusCode).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV !== 'production' && statusCode >= 500 && { stack: err.stack }),
  });
});

// ─── Start Server ─────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 GigConnect Server running on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV}`);
  console.log(`🌐 API: http://localhost:${PORT}/api/health\n`);
  
  // Start automated background meeting reminder checker
  startMeetingReminderScheduler();
});
