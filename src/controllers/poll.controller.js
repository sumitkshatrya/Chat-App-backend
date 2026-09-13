import Poll from "../models/poll.model.js";
import Message from "../models/message.model.js";
import { io } from "../lib/socket.js";

// Create Poll Message
export const createPoll = async (req, res) => {
  try {
    const { question, options, conversationId, groupId, isMultipleChoice, isAnonymous } = req.body;
    const creatorId = req.user._id;

    if (!question || !options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ message: "Question and at least 2 options are required" });
    }

    const poll = new Poll({
      question,
      options: options.map((opt) => ({ text: opt, votes: [] })),
      creator: creatorId,
      conversationId: conversationId || null,
      groupId: groupId || null,
      isMultipleChoice: isMultipleChoice || false,
      isAnonymous: isAnonymous || false,
    });

    await poll.save();
    await poll.populate("creator", "fullName profilePic");

    // Create container message for poll
    const newMessage = new Message({
      senderId: creatorId,
      conversationId: conversationId || null,
      groupId: groupId || null,
      pollId: poll._id,
      text: `📊 Poll: ${question}`,
    });

    await newMessage.save();
    await newMessage.populate("senderId", "fullName profilePic");
    newMessage.pollId = poll;

    if (groupId) {
      io.to(groupId).emit(`group:${groupId}:newMessage`, newMessage);
    }

    res.status(201).json({ poll, message: newMessage });
  } catch (error) {
    console.error("Error in createPoll:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Vote on Poll
export const votePoll = async (req, res) => {
  try {
    const { id: pollId } = req.params;
    const { optionIndex } = req.body;
    const userId = req.user._id;

    const poll = await Poll.findById(pollId);
    if (!poll) return res.status(404).json({ message: "Poll not found" });

    if (optionIndex < 0 || optionIndex >= poll.options.length) {
      return res.status(400).json({ message: "Invalid option index" });
    }

    // Single choice rule: remove previous votes if not multiple choice
    if (!poll.isMultipleChoice) {
      poll.options.forEach((opt) => {
        const vIdx = opt.votes.indexOf(userId);
        if (vIdx > -1) opt.votes.splice(vIdx, 1);
      });
    }

    // Toggle vote on selected option
    const votesArr = poll.options[optionIndex].votes;
    const existingIndex = votesArr.indexOf(userId);
    if (existingIndex > -1) {
      votesArr.splice(existingIndex, 1);
    } else {
      votesArr.push(userId);
    }

    await poll.save();
    await poll.populate("creator", "fullName profilePic");

    // Broadcast live poll update
    if (poll.groupId) {
      io.to(poll.groupId.toString()).emit("poll:voted", poll);
    }

    res.status(200).json(poll);
  } catch (error) {
    console.error("Error in votePoll:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

