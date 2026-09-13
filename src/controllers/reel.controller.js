import Reel from "../models/reel.model.js";
import ReelComment from "../models/reelComment.model.js";
import cloudinary from "../lib/cloudinary.js";

// Fetch Reels feed
export const getReelsFeed = async (req, res) => {
  try {
    const { limit = 20, hashtag } = req.query;
    const query = {};
    if (hashtag) query.hashtags = hashtag.toLowerCase();

    const reels = await Reel.find(query)
      .populate("creator", "fullName profilePic username status bio")
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.status(200).json(reels);
  } catch (error) {
    console.error("Error in getReelsFeed:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Upload new Reel
export const createReel = async (req, res) => {
  try {
    const { videoUrl, thumbnailUrl, caption, hashtags } = req.body;
    const creatorId = req.user._id;

    let processedVideoUrl = videoUrl;
    if (videoUrl && videoUrl.startsWith("data:")) {
      const uploadResponse = await cloudinary.uploader.upload(videoUrl, {
        resource_type: "video",
      });
      processedVideoUrl = uploadResponse.secure_url;
    }

    let processedThumbUrl = thumbnailUrl || "";
    if (thumbnailUrl && thumbnailUrl.startsWith("data:")) {
      const uploadResponse = await cloudinary.uploader.upload(thumbnailUrl);
      processedThumbUrl = uploadResponse.secure_url;
    }

    const parsedHashtags = (hashtags || [])
      .map((h) => h.replace("#", "").trim().toLowerCase())
      .filter(Boolean);

    const newReel = new Reel({
      creator: creatorId,
      videoUrl: processedVideoUrl,
      thumbnailUrl: processedThumbUrl,
      caption: caption || "",
      hashtags: parsedHashtags,
    });

    await newReel.save();
    await newReel.populate("creator", "fullName profilePic username");

    res.status(201).json(newReel);
  } catch (error) {
    console.error("Error in createReel:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Toggle Like on Reel
export const toggleLikeReel = async (req, res) => {
  try {
    const { id: reelId } = req.params;
    const userId = req.user._id;

    const reel = await Reel.findById(reelId);
    if (!reel) return res.status(404).json({ message: "Reel not found" });

    const likeIndex = reel.likes.indexOf(userId);
    if (likeIndex > -1) {
      reel.likes.splice(likeIndex, 1);
    } else {
      reel.likes.push(userId);
    }

    await reel.save();
    await reel.populate("creator", "fullName profilePic username");

    res.status(200).json(reel);
  } catch (error) {
    console.error("Error in toggleLikeReel:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Fetch Reel Comments
export const getReelComments = async (req, res) => {
  try {
    const { id: reelId } = req.params;
    const comments = await ReelComment.find({ reelId })
      .populate("user", "fullName profilePic username")
      .sort({ createdAt: -1 });

    res.status(200).json(comments);
  } catch (error) {
    console.error("Error in getReelComments:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Add Comment on Reel
export const addReelComment = async (req, res) => {
  try {
    const { id: reelId } = req.params;
    const { text } = req.body;
    const userId = req.user._id;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const comment = new ReelComment({
      reelId,
      user: userId,
      text: text.trim(),
    });

    await comment.save();
    await comment.populate("user", "fullName profilePic username");

    // Increment comments count on Reel
    await Reel.findByIdAndUpdate(reelId, { $inc: { commentsCount: 1 } });

    res.status(201).json(comment);
  } catch (error) {
    console.error("Error in addReelComment:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

