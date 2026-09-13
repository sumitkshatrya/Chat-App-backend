import Status from "../models/status.model.js";
import { Friendship } from "../models/friend.model.js";
import cloudinary from "../lib/cloudinary.js";

// Fetch active 24h statuses
export const getActiveStatuses = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find user's friends
    const friendships = await Friendship.find({
      $or: [{ user1: userId }, { user2: userId }],
    });

    const friendIds = friendships.map((f) =>
      f.user1.toString() === userId.toString() ? f.user2 : f.user1
    );

    const allowedUserIds = [userId, ...friendIds];

    const statuses = await Status.find({
      user: { $in: allowedUserIds },
    })
      .populate("user", "fullName profilePic email username")
      .populate("views.user", "fullName profilePic")
      .sort({ createdAt: -1 });

    res.status(200).json(statuses);
  } catch (error) {
    console.error("Error in getActiveStatuses:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Create new status
export const createStatus = async (req, res) => {
  try {
    const { type, content, caption, backgroundColor, privacy } = req.body;
    const userId = req.user._id;

    let mediaUrl = content;
    if (content && content.startsWith("data:")) {
      const uploadResponse = await cloudinary.uploader.upload(content, {
        resource_type: "auto",
      });
      mediaUrl = uploadResponse.secure_url;
    }

    const newStatus = new Status({
      user: userId,
      type: type || "text",
      content: mediaUrl || "",
      caption: caption || "",
      backgroundColor: backgroundColor || "#4f46e5",
      privacy: privacy || "friends",
    });

    await newStatus.save();
    await newStatus.populate("user", "fullName profilePic email username");

    res.status(201).json(newStatus);
  } catch (error) {
    console.error("Error in createStatus:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Record status view
export const recordStatusView = async (req, res) => {
  try {
    const { id: statusId } = req.params;
    const userId = req.user._id;

    const status = await Status.findById(statusId);
    if (!status) return res.status(404).json({ message: "Status not found" });

    const existingView = status.views.find(
      (v) => v.user.toString() === userId.toString()
    );

    if (!existingView) {
      status.views.push({ user: userId, viewedAt: new Date() });
      await status.save();
    }

    res.status(200).json(status);
  } catch (error) {
    console.error("Error in recordStatusView:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


// React to status
export const reactToStatus = async (req, res) => {
  try {
    const { id: statusId } = req.params;
    const { emoji } = req.body;
    const userId = req.user._id;

    const status = await Status.findById(statusId);
    if (!status) return res.status(404).json({ message: "Status not found" });

    status.reactions.push({ user: userId, emoji });
    await status.save();

    res.status(200).json(status);
  } catch (error) {
    console.error("Error in reactToStatus:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Delete status
export const deleteStatus = async (req, res) => {
  try {
    const { id: statusId } = req.params;
    const userId = req.user._id;

    const status = await Status.findById(statusId);
    if (!status) return res.status(404).json({ message: "Status not found" });

    if (status.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Unauthorized to delete this status" });
    }

    await Status.findByIdAndDelete(statusId);
    res.status(200).json({ message: "Status deleted successfully" });
  } catch (error) {
    console.error("Error in deleteStatus:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


