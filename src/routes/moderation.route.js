import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createReport,
  getReports,
  updateReportStatus,
  getAdminMetrics,
} from "../controllers/moderation.controller.js";

const router = express.Router();

router.post("/report", protectRoute, createReport);
router.get("/reports", protectRoute, getReports);
router.put("/reports/:id", protectRoute, updateReportStatus);
router.get("/metrics", protectRoute, getAdminMetrics);

export default router;

