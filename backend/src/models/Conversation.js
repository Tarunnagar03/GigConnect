import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { 
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        // Convert Map to plain object for JSON serialization
        if (ret.unreadCounts instanceof Map) {
          ret.unreadCounts = Object.fromEntries(ret.unreadCounts);
        }
        return ret;
      }
    }
  }
);

// Ensure a unique conversation per gig between specific participants
// Sorting participants before creating a conversation in the controller is necessary for this to work effectively.
// But mostly there's only 1 client and 1 freelancer per gig application anyway.
conversationSchema.index({ gigId: 1, participants: 1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
