import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  chatWithAI,
  extractTasks,
  generateSmartReplies,
  rewriteText,
  summarizeChat,
  translateText,
} from "../controllers/ai.controller.js";

const router = express.Router();

router.post("/chat", protectRoute, chatWithAI);
router.post("/summarize", protectRoute, summarizeChat);
router.post("/rewrite", protectRoute, rewriteText);
router.post("/translate", protectRoute, translateText);
router.post("/extract-tasks", protectRoute, extractTasks);
router.post("/smart-replies", protectRoute, generateSmartReplies);

export default router;
