import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import Group from "../models/group.model.js";

// Get or Create Direct Conversation between logged-in user and another user
export const getOrCreateDirectConversation = async (req, res) => {
  try {
    const { userId: partnerId } = req.body;
    const userId = req.user._id;

    if (!partnerId) {
      return res.status(400).json({ message: "Partner userId is required" });
    }

    let conversation = await Conversation.findOne({
      type: "direct",
      "participants.user": { $all: [userId, partnerId] },
    })
      .populate("participants.user", "fullName email profilePic status bio lastSeen")
      .populate("lastMessage");

    if (!conversation) {
      conversation = new Conversation({
        type: "direct",
        participants: [
          { user: userId, role: "member" },
          { user: partnerId, role: "member" },
        ],
      });

      await conversation.save();
      conversation = await Conversation.findById(conversation._id)
        .populate("participants.user", "fullName email profilePic status bio lastSeen")
        .populate("lastMessage");
    }

    res.status(200).json(conversation);
  } catch (error) {
    console.error("Error in getOrCreateDirectConversation:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Get User's Active Conversations List
export const getUserConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({
      "participants.user": userId,
    })
      .populate("participants.user", "fullName email profilePic status bio lastSeen")
      .populate("groupId", "name description groupImage members admin")
      .populate({
        path: "lastMessage",
        populate: { path: "senderId", select: "fullName profilePic" },
      })
      .sort({ updatedAt: -1 });

    res.status(200).json(conversations);
  } catch (error) {
    console.error("Error in getUserConversations:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Toggle Pin / Mute / Archive status for conversation
export const toggleConversationSetting = async (req, res) => {
  try {
    const { id: conversationId } = req.params;
    const { setting } = req.body; // "pinned", "muted", "archived"
    const userId = req.user._id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    const participant = conversation.participants.find(
      (p) => p.user.toString() === userId.toString()
    );

    if (!participant) {
      return res.status(403).json({ message: "Not a participant in conversation" });
    }

    if (setting === "pinned") participant.pinned = !participant.pinned;
    if (setting === "muted") participant.muted = !participant.muted;
    if (setting === "archived") participant.archived = !participant.archived;

    await conversation.save();
    res.status(200).json(conversation);
  } catch (error) {
    console.error("Error in toggleConversationSetting:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
