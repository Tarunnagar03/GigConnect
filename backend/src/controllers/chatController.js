import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Meeting from '../models/Meeting.js';
import Gig from '../models/Gig.js';
import AppError from '../utils/AppError.js';
import { io } from '../../server.js'; // We will export io from server.js

// ─── GET CONVERSATIONS (Inbox) ───────────────────────────────────
export const getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    
    const conversations = await Conversation.find({ participants: userId })
      .populate('participants', 'name avatar role freelancerProfile clientProfile')
      .populate('gigId', 'title status')
      .populate({
        path: 'lastMessage',
        select: 'content senderId type createdAt isRead',
      })
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      data: { conversations },
    });
  } catch (err) {
    next(err);
  }
};

// ─── CREATE OR GET CONVERSATION ──────────────────────────────────
export const createOrGetConversation = async (req, res, next) => {
  try {
    const { gigId, targetUserId } = req.body;
    const currentUserId = req.user._id;

    if (!gigId || !targetUserId) {
      return next(new AppError('Gig ID and Target User ID are required', 400));
    }

    // Verify gig exists
    const gig = await Gig.findById(gigId);
    if (!gig) return next(new AppError('Gig not found', 404));

    // Sort participants to ensure uniqueness (always [smallerId, largerId])
    const participants = [currentUserId.toString(), targetUserId.toString()].sort();

    let conversation = await Conversation.findOne({
      gigId,
      participants: { $all: participants },
    })
      .populate('participants', 'name avatar role freelancerProfile clientProfile')
      .populate('gigId', 'title status');

    if (!conversation) {
      conversation = await Conversation.create({
        gigId,
        participants,
        unreadCounts: {
          [participants[0]]: 0,
          [participants[1]]: 0,
        },
      });
      // Re-fetch to populate
      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'name avatar role freelancerProfile clientProfile')
        .populate('gigId', 'title status');
    }

    res.json({
      success: true,
      data: { conversation },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET MESSAGES ───────────────────────────────────────────────
export const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return next(new AppError('Conversation not found or unauthorized', 404));
    }

    // Reset unread count for current user
    if (conversation.unreadCounts.get(req.user._id.toString()) > 0) {
      conversation.unreadCounts.set(req.user._id.toString(), 0);
      await conversation.save();
    }

    const messages = await Message.find({ conversationId })
      .populate('meetingId')
      .sort({ createdAt: 1 }); // Oldest to newest for chat UI

    res.json({
      success: true,
      data: { messages },
    });
  } catch (err) {
    next(err);
  }
};

// ─── SEND MESSAGE ───────────────────────────────────────────────
export const sendMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;
    const senderId = req.user._id;

    if (!content || content.trim() === '') {
      return next(new AppError('Message content cannot be empty', 400));
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: senderId,
    });

    if (!conversation) {
      return next(new AppError('Conversation not found or unauthorized', 404));
    }

    // Identify recipient
    const receiverId = conversation.participants.find((id) => id.toString() !== senderId.toString());

    const message = await Message.create({
      conversationId,
      senderId,
      content: content.trim(),
      type: 'text',
    });

    // Update conversation last message and unread count
    conversation.lastMessage = message._id;
    const currentUnread = conversation.unreadCounts.get(receiverId.toString()) || 0;
    conversation.unreadCounts.set(receiverId.toString(), currentUnread + 1);
    await conversation.save();

    // Populate the message before emitting so frontend gets all fields
    const populatedMsg = await Message.findById(message._id).populate('senderId', 'name');

    // Emit via Socket.io to the conversation room
    io.to(conversationId.toString()).emit('new_message', populatedMsg);
    // Emit notification to receiver's personal room
    io.to(receiverId.toString()).emit('new_message_notification', {
      conversationId,
      message: populatedMsg,
    });

    res.status(201).json({
      success: true,
      data: { message: populatedMsg },
    });
  } catch (err) {
    next(err);
  }
};

// ─── MARK MESSAGES AS READ ──────────────────────────────────────
export const markAsRead = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return next(new AppError('Conversation not found', 404));
    }

    await Message.updateMany(
      { conversationId, senderId: { $ne: req.user._id }, isRead: false },
      { $set: { isRead: true } }
    );

    conversation.unreadCounts.set(req.user._id.toString(), 0);
    await conversation.save();

    io.to(conversationId.toString()).emit('messages_read', {
      conversationId,
      readBy: req.user._id.toString(),
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// ─── PROPOSE MEETING ────────────────────────────────────────────
export const proposeMeeting = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { type, date, location } = req.body;
    const requesterId = req.user._id;

    if (!type || !date) {
      return next(new AppError('Meeting type and date are required', 400));
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: requesterId,
    });

    if (!conversation) {
      return next(new AppError('Conversation not found', 404));
    }

    const receiverId = conversation.participants.find((id) => id.toString() !== requesterId.toString());

    // Generate Jitsi Link if video
    let link;
    if (type === 'video') {
      const roomName = `GigConnect-${conversationId.toString().slice(-6)}-${Date.now()}`;
      link = `https://meet.jit.si/${roomName}`;
    }

    const meeting = await Meeting.create({
      conversationId,
      gigId: conversation.gigId,
      requesterId,
      receiverId,
      type,
      date,
      location,
      link,
    });

    // Create a special message for the meeting proposal
    const message = await Message.create({
      conversationId,
      senderId: requesterId,
      type: 'meeting',
      meetingId: meeting._id,
    });

    // Update conversation
    conversation.lastMessage = message._id;
    const currentUnread = conversation.unreadCounts.get(receiverId.toString()) || 0;
    conversation.unreadCounts.set(receiverId.toString(), currentUnread + 1);
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate('meetingId');

    // Emit socket events
    io.to(conversationId.toString()).emit('new_message', populatedMessage);
    io.to(receiverId.toString()).emit('new_message_notification', {
      conversationId,
      message: populatedMessage,
    });

    res.status(201).json({
      success: true,
      data: { meeting, message: populatedMessage },
    });
  } catch (err) {
    next(err);
  }
};

// ─── UPDATE MEETING ───────────────────────────────────────────────
export const updateMeeting = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes, isMissed, date, type, location } = req.body;

    if (status && !['accepted', 'rejected', 'cancelled', 'rescheduled'].includes(status)) {
      return next(new AppError('Invalid status', 400));
    }

    const meeting = await Meeting.findById(id);
    if (!meeting) return next(new AppError('Meeting not found', 404));

    // Allow requester to cancel, receiver to accept/reject
    const isRequester = meeting.requesterId.toString() === req.user._id.toString();
    const isReceiver = meeting.receiverId.toString() === req.user._id.toString();

    if (!isRequester && !isReceiver) {
      return next(new AppError('Unauthorized', 403));
    }
    
    if (isReceiver && status === 'cancelled') {
        return next(new AppError('Receiver cannot cancel, only reject', 400));
    }
    if (isRequester && (status === 'accepted' || status === 'rejected')) {
        return next(new AppError('Requester cannot accept/reject their own proposal', 400));
    }

    if (status !== undefined) meeting.status = status;
    if (notes !== undefined) meeting.notes = notes;
    if (isMissed !== undefined) meeting.isMissed = isMissed;
    if (date !== undefined) meeting.date = date;
    if (type !== undefined) meeting.type = type;
    if (location !== undefined) meeting.location = location;

    await meeting.save();

    // Create a system message only if status changed
    if (status) {
      let contentText = `Meeting ${status}`;
      if (status === 'accepted') contentText = 'Meeting accepted. Check the link above to join when it starts.';
      if (status === 'rescheduled') contentText = 'Meeting rescheduled. Waiting for approval.';
      
      const message = await Message.create({
        conversationId: meeting.conversationId,
        senderId: req.user._id, // the one taking action
        content: contentText,
        type: 'system',
      });
      io.to(meeting.conversationId.toString()).emit('new_message', message);
    }
    
    // Emit socket event for meeting update
    io.to(meeting.conversationId.toString()).emit('meeting_updated', meeting);

    res.json({
      success: true,
      data: { meeting },
    });
  } catch (err) {
    next(err);
  }
};
