import { aiService } from "../lib/ai.service.js";
import Message from "../models/message.model.js";

// AI Assistant Chat Response
export const chatWithAI = async (req, res) => {
  try {
    const { prompt, conversationContext } = req.body;
    if (!prompt) {
      return res.status(400).json({ message: "Prompt is required" });
    }

    const reply = await aiService.generateChatResponse(prompt, conversationContext || []);
    res.status(200).json({ reply });
  } catch (error) {
    console.error("Error in chatWithAI controller:", error);
    res.status(500).json({ message: "AI generation error" });
  }
};

// Summarize Conversation
export const summarizeChat = async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ message: "Messages array is required" });
    }

    const summary = await aiService.summarizeConversation(messages);
    res.status(200).json({ summary });
  } catch (error) {
    console.error("Error in summarizeChat controller:", error);
    res.status(500).json({ message: "AI summarization error" });
  }
};

// Rewrite Text (Tone adjustment)
export const rewriteText = async (req, res) => {
  try {
    const { text, tone } = req.body;
    if (!text) {
      return res.status(400).json({ message: "Text is required" });
    }

    const rewritten = await aiService.rewriteText(text, tone || "professional");
    res.status(200).json({ rewritten });
  } catch (error) {
    console.error("Error in rewriteText controller:", error);
    res.status(500).json({ message: "AI rewrite error" });
  }
};

// Translate Text
export const translateText = async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    if (!text) {
      return res.status(400).json({ message: "Text is required" });
    }

    const translation = await aiService.translateText(text, targetLanguage || "Spanish");
    res.status(200).json({ translation });
  } catch (error) {
    console.error("Error in translateText controller:", error);
    res.status(500).json({ message: "AI translation error" });
  }
};

// Extract Tasks from Chat
export const extractTasks = async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ message: "Messages array is required" });
    }

    const tasks = await aiService.extractTasks(messages);
    res.status(200).json({ tasks });
  } catch (error) {
    console.error("Error in extractTasks controller:", error);
    res.status(500).json({ message: "AI task extraction error" });
  }
};

// Generate Smart Replies
export const generateSmartReplies = async (req, res) => {
  try {
    const { messages } = req.body;
    const replies = await aiService.generateSmartReplies(messages || []);
    res.status(200).json({ replies });
  } catch (error) {
    console.error("Error in generateSmartReplies controller:", error);
    res.status(500).json({ message: "AI reply generation error" });
  }
};
