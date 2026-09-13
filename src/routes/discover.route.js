import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getDiscoverFeed } from "../controllers/discover.controller.js";

const router = express.Router();

router.get("/", protectRoute, getDiscoverFeed);

export default router;

