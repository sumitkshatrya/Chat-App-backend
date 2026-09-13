import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getOrCreateDirectConversation,
  getUserConversations,
  toggleConversationSetting,
} from "../controllers/conversation.controller.js";

const router = express.Router();

router.get("/", protectRoute, getUserConversations);
router.post("/direct", protectRoute, getOrCreateDirectConversation);
router.patch("/:id/settings", protectRoute, toggleConversationSetting);

export default router;
