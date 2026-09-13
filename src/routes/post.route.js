import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createPost,
  getFeedPosts,
  getUserPosts,
  reactToPost,
  addPostComment,
  getPostComments,
  repostPost,
  deletePost,
} from "../controllers/post.controller.js";

const router = express.Router();

router.get("/feed", protectRoute, getFeedPosts);
router.get("/user/:userId", protectRoute, getUserPosts);
router.post("/", protectRoute, createPost);
router.post("/:id/react", protectRoute, reactToPost);
router.post("/:id/comment", protectRoute, addPostComment);
router.get("/:id/comments", protectRoute, getPostComments);
router.post("/:id/repost", protectRoute, repostPost);
router.delete("/:id", protectRoute, deletePost);

export default router;

