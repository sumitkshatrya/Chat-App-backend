import Group from "../models/group.model.js";
import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import cloudinary from "../lib/cloudinary.js";
import { io } from "../lib/socket.js";

export const createGroup = async (req, res) => {
  try {
    const { name, description, members, groupImage } = req.body;
    const adminId = req.user._id;

    let imageUrl = "";
    if (groupImage && groupImage.startsWith("data:image")) {
      const uploadResponse = await cloudinary.uploader.upload(groupImage);
      imageUrl = uploadResponse.secure_url;
    }

    const allMembers = Array.from(new Set([...(members || []), adminId.toString()]));

    const roles = allMembers.map((mId) => ({
      user: mId,
      role: mId === adminId.toString() ? "admin" : "member",
    }));

    const group = new Group({
      name,
      description: description || "",
      admin: adminId,
      members: allMembers,
      roles,
      groupImage: imageUrl,
    });

    await group.save();

    // Create group conversation entry
    const conversation = new Conversation({
      type: "group",
      groupId: group._id,
      participants: allMembers.map((mId) => ({
        user: mId,
        role: mId === adminId.toString() ? "admin" : "member",
      })),
    });
    await conversation.save();

    group.conversationId = conversation._id;
    await group.save();

    await group.populate("members", "fullName profilePic email bio status");
    res.status(201).json(group);
  } catch (error) {
    console.log("Error in createGroup:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getUserGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Group.find({
      members: userId,
    })
      .populate("members", "fullName profilePic email status bio")
      .populate("admin", "fullName profilePic");

    res.status(200).json(groups);
  } catch (error) {
    console.log("Error in getUserGroups:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    if (!group.members.map((m) => m.toString()).includes(userId.toString())) {
      return res.status(403).json({ error: "Access denied" });
    }

    const messages = await Message.find({ groupId })
      .populate("senderId", "fullName profilePic")
      .populate("replyTo", "text senderId image attachments")
      .sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getGroupMessages:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendGroupMessage = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { text, image, attachments, replyTo } = req.body;
    const senderId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    if (!group.members.map((m) => m.toString()).includes(senderId.toString())) {
      return res.status(403).json({ error: "Access denied" });
    }

    let imageUrl = "";
    if (image && image.startsWith("data:image")) {
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    } else if (image) {
      imageUrl = image;
    }

    const newMessage = new Message({
      senderId,
      groupId,
      text: text || "",
      image: imageUrl,
      attachments: attachments || [],
      replyTo: replyTo || null,
    });

    await newMessage.save();
    await newMessage.populate("senderId", "fullName profilePic");
    if (replyTo) {
      await newMessage.populate("replyTo", "text senderId image attachments");
    }

    // Broadcast room socket event
    io.to(groupId).emit(`group:${groupId}:newMessage`, newMessage);

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendGroupMessage:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Add Members to Group
export const addGroupMembers = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { memberIds } = req.body;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    // Check admin / mod permission
    if (group.admin.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Only group admins can add members" });
    }

    const updatedMembers = Array.from(
      new Set([...group.members.map((m) => m.toString()), ...(memberIds || [])])
    );
    group.members = updatedMembers;
    await group.save();
    await group.populate("members", "fullName profilePic email status bio");

    res.status(200).json(group);
  } catch (error) {
    console.error("Error in addGroupMembers:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Leave Group
export const leaveGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    group.members = group.members.filter((m) => m.toString() !== userId.toString());
    await group.save();

    res.status(200).json({ message: "Left group successfully" });
  } catch (error) {
    console.error("Error in leaveGroup:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};