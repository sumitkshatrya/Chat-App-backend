import Reel from "../models/reel.model.js";
import User from "../models/user.model.js";
import Group from "../models/group.model.js";

export const getDiscoverFeed = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Popular Creators
    const creators = await User.find({ _id: { $ne: userId } })
      .select("fullName email profilePic status bio username")
      .limit(6);

    // 2. Recommended Reels
    const recommendedReels = await Reel.find()
      .populate("creator", "fullName profilePic username")
      .sort({ likes: -1, createdAt: -1 })
      .limit(8);

    // 3. Recommended Groups / Communities
    const communities = await Group.find()
      .select("name description groupImage members")
      .limit(6);

    // 4. Trending Hashtags (Aggregated from Reels)
    const hashtagsAggregation = await Reel.aggregate([
      { $unwind: "$hashtags" },
      { $group: { _id: "$hashtags", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]);

    const trendingHashtags = hashtagsAggregation.map((h) => ({
      tag: h._id,
      count: h.count,
    }));

    res.status(200).json({
      creators,
      recommendedReels,
      communities,
      trendingHashtags,
    });
  } catch (error) {
    console.error("Error in getDiscoverFeed:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

