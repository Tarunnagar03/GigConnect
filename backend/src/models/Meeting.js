import mongoose from 'mongoose';

const meetingSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['video', 'in_person', 'phone_call'],
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled', 'rescheduled'],
      default: 'pending',
    },
    location: {
      type: String, // Address for in-person
    },
    link: {
      type: String, // Jitsi URL for video or Phone number for phone_call
    },
    notes: {
      type: String,
      default: '',
    },
    isMissed: {
      type: Boolean,
      default: false,
    },
    reminder1HrSent: {
      type: Boolean,
      default: false,
    },
    reminder30MinSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Meeting = mongoose.model('Meeting', meetingSchema);

export default Meeting;
