import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createCommunity,
  getCommunities,
  joinCommunity,
  leaveCommunity,
  addChannel,
} from "../controllers/community.controller.js";

const router = express.Router();

router.get("/", protectRoute, getCommunities);
router.post("/", protectRoute, createCommunity);
router.post("/:id/join", protectRoute, joinCommunity);
router.post("/:id/leave", protectRoute, leaveCommunity);
router.post("/:id/channels", protectRoute, addChannel);

export default router;

