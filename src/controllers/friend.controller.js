import { FriendRequest, Friendship } from "../models/friend.model.js";
import User from "../models/user.model.js";

// Get user's friends & pending requests & suggested people
export const getFriendsAndRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Fetch Friendship connections
    const friendships = await Friendship.find({
      $or: [{ user1: userId }, { user2: userId }],
    })
      .populate("user1", "fullName email profilePic status bio username")
      .populate("user2", "fullName email profilePic status bio username");

    const friends = friendships.map((f) =>
      f.user1._id.toString() === userId.toString() ? f.user2 : f.user1
    );

    // 2. Fetch Received Friend Requests
    const receivedRequests = await FriendRequest.find({
      receiver: userId,
      status: "pending",
    }).populate("sender", "fullName email profilePic status bio username");

    // 3. Fetch Sent Friend Requests
    const sentRequests = await FriendRequest.find({
      sender: userId,
      status: "pending",
    }).populate("receiver", "fullName email profilePic status bio username");

    // 4. People You May Know (Suggested Users excluding existing friends/requests)
    const friendIds = friends.map((f) => f._id.toString());
    const sentIds = sentRequests.map((r) => r.receiver._id.toString());
    const recIds = receivedRequests.map((r) => r.sender._id.toString());
    const excludedIds = [userId.toString(), ...friendIds, ...sentIds, ...recIds];

    const suggestions = await User.find({ _id: { $nin: excludedIds } })
      .select("fullName email profilePic status bio username")
      .limit(10);

    res.status(200).json({
      friends,
      receivedRequests,
      sentRequests,
      suggestions,
    });
  } catch (error) {
    console.error("Error in getFriendsAndRequests:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Send Friend Request
export const sendFriendRequest = async (req, res) => {
  try {
    const { receiverId } = req.body;
    const senderId = req.user._id;

    if (!receiverId || receiverId === senderId.toString()) {
      return res.status(400).json({ message: "Invalid receiver user ID" });
    }

    const existingReq = await FriendRequest.findOne({
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
    });

    if (existingReq) {
      return res.status(400).json({ message: "Friend request already exists" });
    }

    const request = new FriendRequest({
      sender: senderId,
      receiver: receiverId,
      status: "pending",
    });

    await request.save();
    await request.populate("receiver", "fullName profilePic");

    res.status(201).json(request);
  } catch (error) {
    console.error("Error in sendFriendRequest:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Respond to Friend Request (Accept or Decline)
export const respondFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { action } = req.body; // "accept" or "decline"
    const userId = req.user._id;

    const request = await FriendRequest.findById(requestId);
    if (!request || request.receiver.toString() !== userId.toString()) {
      return res.status(404).json({ message: "Friend request not found" });
    }

    if (action === "accept") {
      request.status = "accepted";
      await request.save();

      // Create bi-directional friendship
      const friendship = new Friendship({
        user1: request.sender,
        user2: request.receiver,
      });
      await friendship.save();

      return res.status(200).json({ message: "Friend request accepted", friendship });
    } else {
      await FriendRequest.findByIdAndDelete(requestId);
      return res.status(200).json({ message: "Friend request declined" });
    }
  } catch (error) {
    console.error("Error in respondFriendRequest:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Remove Friend
export const removeFriend = async (req, res) => {
  try {
    const { friendId } = req.params;
    const userId = req.user._id;

    await Friendship.findOneAndDelete({
      $or: [
        { user1: userId, user2: friendId },
        { user1: friendId, user2: userId },
      ],
    });

    res.status(200).json({ message: "Friend removed successfully" });
  } catch (error) {
    console.error("Error in removeFriend:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

