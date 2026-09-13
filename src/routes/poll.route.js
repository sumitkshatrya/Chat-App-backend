import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { createPoll, votePoll } from "../controllers/poll.controller.js";

const router = express.Router();

router.post("/", protectRoute, createPoll);
router.post("/:id/vote", protectRoute, votePoll);

export default router;

