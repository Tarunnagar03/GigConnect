import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
  markAsRead,
  proposeMeeting,
  updateMeeting,
} from '../controllers/chatController.js';

const router = express.Router();

router.use(protect);

// Conversations
router.get('/conversations', getConversations);
router.post('/conversations', createOrGetConversation);

// Messages
router.get('/conversations/:conversationId/messages', getMessages);
router.post('/conversations/:conversationId/messages', sendMessage);
router.put('/conversations/:conversationId/read', markAsRead);

// Meetings
router.post('/conversations/:conversationId/meetings', proposeMeeting);
router.put('/meetings/:id', updateMeeting);

export default router;
