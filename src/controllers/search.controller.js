import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import Group from "../models/group.model.js";

export const globalSearch = async (req, res) => {
  try {
    const { query } = req.query;
    const userId = req.user._id;

    if (!query || query.trim().length === 0) {
      return res.status(200).json({ users: [], groups: [], messages: [] });
    }

    const regex = new RegExp(query.trim(), "i");

    // 1. Search Users
    const users = await User.find({
      _id: { $ne: userId },
      $or: [{ fullName: regex }, { email: regex }, { username: regex }],
    })
      .select("fullName email profilePic status bio username")
      .limit(10);

    // 2. Search Groups
    const groups = await Group.find({
      members: userId,
      $or: [{ name: regex }, { description: regex }],
    })
      .select("name description groupImage members")
      .limit(10);

    // 3. Search Messages
    const messages = await Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }],
      text: regex,
      isDeleted: false,
    })
      .populate("senderId", "fullName profilePic")
      .populate("receiverId", "fullName profilePic")
      .sort({ createdAt: -1 })
      .limit(15);

    res.status(200).json({ users, groups, messages });
  } catch (error) {
    console.error("Error in globalSearch controller:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
