import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  deleteMessage,
  editMessage,
  getMessages,
  getUsersForSidebar,
  sendMessage,
  togglePinMessage,
  toggleReaction,
  toggleSaveMessage,
} from "../controllers/message.controller.js";

const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.get("/:id", protectRoute, getMessages);
router.post("/send/:id", protectRoute, sendMessage);
router.post("/:id/reactions", protectRoute, toggleReaction);
router.put("/:id", protectRoute, editMessage);
router.delete("/:id", protectRoute, deleteMessage);
router.post("/:id/pin", protectRoute, togglePinMessage);
router.post("/:id/save", protectRoute, toggleSaveMessage);

export default router;