import Community from "../models/community.model.js";

export const createCommunity = async (req, res) => {
  try {
    const { name, description, category, privacy } = req.body;
    const userId = req.user._id;

    const community = new Community({
      name,
      description: description || "",
      category: category || "Technology",
      privacy: privacy || "public",
      owner: userId,
      admins: [userId],
      members: [userId],
      channels: [
        { name: "general", type: "general", description: "General discussion" },
        { name: "announcements", type: "announcements", description: "Official updates" },
      ],
    });

    await community.save();
    await community.populate("owner", "fullName profilePic username");

    res.status(201).json(community);
  } catch (error) {
    console.error("Error in createCommunity:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getCommunities = async (req, res) => {
  try {
    const communities = await Community.find()
      .populate("owner", "fullName profilePic username")
      .sort({ createdAt: -1 });

    res.status(200).json(communities);
  } catch (error) {
    console.error("Error in getCommunities:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const joinCommunity = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const community = await Community.findById(id);
    if (!community) return res.status(404).json({ message: "Community not found" });

    if (!community.members.includes(userId)) {
      community.members.push(userId);
      await community.save();
    }

    res.status(200).json(community);
  } catch (error) {
    console.error("Error in joinCommunity:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const leaveCommunity = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const community = await Community.findById(id);
    if (!community) return res.status(404).json({ message: "Community not found" });

    community.members = community.members.filter(
      (m) => m.toString() !== userId.toString()
    );
    await community.save();

    res.status(200).json(community);
  } catch (error) {
    console.error("Error in leaveCommunity:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const addChannel = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, description } = req.body;

    const community = await Community.findById(id);
    if (!community) return res.status(404).json({ message: "Community not found" });

    community.channels.push({ name, type: type || "general", description: description || "" });
    await community.save();

    res.status(201).json(community);
  } catch (error) {
    console.error("Error in addChannel:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

