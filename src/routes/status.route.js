import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createStatus,
  deleteStatus,
  getActiveStatuses,
  reactToStatus,
  recordStatusView,
} from "../controllers/status.controller.js";

const router = express.Router();

router.get("/", protectRoute, getActiveStatuses);
router.post("/", protectRoute, createStatus);
router.delete("/:id", protectRoute, deleteStatus);
router.post("/:id/view", protectRoute, recordStatusView);
router.post("/:id/react", protectRoute, reactToStatus);

export default router;

