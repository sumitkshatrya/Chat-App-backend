import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { createEvent, getEvents, rsvpEvent } from "../controllers/event.controller.js";

const router = express.Router();

router.get("/", protectRoute, getEvents);
router.post("/", protectRoute, createEvent);
router.post("/:id/rsvp", protectRoute, rsvpEvent);

export default router;

