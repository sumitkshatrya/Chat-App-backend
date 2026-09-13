import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getFriendsAndRequests,
  removeFriend,
  respondFriendRequest,
  sendFriendRequest,
} from "../controllers/friend.controller.js";

const router = express.Router();

router.get("/", protectRoute, getFriendsAndRequests);
router.post("/request", protectRoute, sendFriendRequest);
router.post("/request/:requestId/respond", protectRoute, respondFriendRequest);
router.delete("/:friendId", protectRoute, removeFriend);

export default router;

