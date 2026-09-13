import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["direct", "group", "ai"],
      default: "direct",
    },
    participants: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        role: {
          type: String,
          enum: ["admin", "moderator", "member"],
          default: "member",
        },
        unreadCount: {
          type: Number,
          default: 0,
        },
        muted: {
          type: Boolean,
          default: false,
        },
        pinned: {
          type: Boolean,
          default: false,
        },
        archived: {
          type: Boolean,
          default: false,
        },
      },
    ],
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
    isAiConversation: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Fast indexing for finding user conversations
conversationSchema.index({ "participants.user": 1, updatedAt: -1 });

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
