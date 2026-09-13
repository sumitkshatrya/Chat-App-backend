import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");
    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;
    const { limit = 50, before } = req.query;

    const query = {
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    };

    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const messages = await Message.find(query)
      .populate("replyTo", "text senderId image attachments")
      .populate("senderId", "fullName profilePic")
      .sort({ createdAt: 1 })
      .limit(Number(limit));

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image, attachments, replyTo } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    let imageUrl = "";
    if (image && image.startsWith("data:image")) {
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    } else if (image) {
      imageUrl = image;
    }

    // Process additional attachments (audio/docs/files)
    let processedAttachments = [];
    if (attachments && Array.isArray(attachments)) {
      for (const att of attachments) {
        if (att.url && att.url.startsWith("data:")) {
          const uploadResponse = await cloudinary.uploader.upload(att.url, {
            resource_type: "auto",
          });
          processedAttachments.push({
            url: uploadResponse.secure_url,
            fileType: att.fileType || "file",
            fileName: att.fileName || "attachment",
            fileSize: att.fileSize || 0,
          });
        } else {
          processedAttachments.push(att);
        }
      }
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text: text || "",
      image: imageUrl,
      attachments: processedAttachments,
      replyTo: replyTo || null,
      readBy: [{ user: senderId, readAt: new Date() }],
    });

    await newMessage.save();
    await newMessage.populate("senderId", "fullName profilePic");
    if (replyTo) {
      await newMessage.populate("replyTo", "text senderId image attachments");
    }

    // Real-time socket delivery
    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Toggle Emoji Reaction on a Message
export const toggleReaction = async (req, res) => {
  try {
    const { id: messageId } = req.params;
    const { emoji } = req.body;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    const existingIndex = message.reactions.findIndex(
      (r) => r.user.toString() === userId.toString() && r.emoji === emoji
    );

    if (existingIndex > -1) {
      message.reactions.splice(existingIndex, 1);
    } else {
      // Remove any previous reaction by same user
      const userIndex = message.reactions.findIndex(
        (r) => r.user.toString() === userId.toString()
      );
      if (userIndex > -1) message.reactions.splice(userIndex, 1);
      message.reactions.push({ user: userId, emoji });
    }

    await message.save();
    await message.populate("senderId", "fullName profilePic");

    // Emit socket update
    if (message.receiverId) {
      const receiverSocketId = getReceiverSocketId(message.receiverId.toString());
      if (receiverSocketId) io.to(receiverSocketId).emit("message:reaction", message);
    }

    res.status(200).json(message);
  } catch (error) {
    console.error("Error in toggleReaction:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Edit Message Text
export const editMessage = async (req, res) => {
  try {
    const { id: messageId } = req.params;
    const { text } = req.body;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: "Message not found" });
    if (message.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Unauthorized edit" });
    }

    message.text = text;
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();

    if (message.receiverId) {
      const receiverSocketId = getReceiverSocketId(message.receiverId.toString());
      if (receiverSocketId) io.to(receiverSocketId).emit("message:update", message);
    }

    res.status(200).json(message);
  } catch (error) {
    console.error("Error in editMessage:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Soft Delete Message
export const deleteMessage = async (req, res) => {
  try {
    const { id: messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: "Message not found" });
    if (message.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Unauthorized delete" });
    }

    message.isDeleted = true;
    message.text = "This message was deleted";
    message.image = "";
    message.attachments = [];
    await message.save();

    if (message.receiverId) {
      const receiverSocketId = getReceiverSocketId(message.receiverId.toString());
      if (receiverSocketId) io.to(receiverSocketId).emit("message:update", message);
    }

    res.status(200).json(message);
  } catch (error) {
    console.error("Error in deleteMessage:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Toggle Pin Message
export const togglePinMessage = async (req, res) => {
  try {
    const { id: messageId } = req.params;
    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: "Message not found" });

    message.isPinned = !message.isPinned;
    await message.save();
    res.status(200).json(message);
  } catch (error) {
    console.error("Error in togglePinMessage:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Toggle Save Message
export const toggleSaveMessage = async (req, res) => {
  try {
    const { id: messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: "Message not found" });

    const savedIndex = message.savedBy.indexOf(userId);
    if (savedIndex > -1) {
      message.savedBy.splice(savedIndex, 1);
    } else {
      message.savedBy.push(userId);
    }

    await message.save();
    res.status(200).json(message);
  } catch (error) {
    console.error("Error in toggleSaveMessage:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
