import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  addReelComment,
  createReel,
  getReelComments,
  getReelsFeed,
  toggleLikeReel,
} from "../controllers/reel.controller.js";

const router = express.Router();

router.get("/", protectRoute, getReelsFeed);
router.post("/", protectRoute, createReel);
router.post("/:id/like", protectRoute, toggleLikeReel);
router.get("/:id/comments", protectRoute, getReelComments);
router.post("/:id/comments", protectRoute, addReelComment);

export default router;

