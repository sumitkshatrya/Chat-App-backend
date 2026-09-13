import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getCreatorAnalytics, generateAICaptions } from "../controllers/creator.controller.js";

const router = express.Router();

router.get("/analytics", protectRoute, getCreatorAnalytics);
router.post("/generate-captions", protectRoute, generateAICaptions);

export default router;

