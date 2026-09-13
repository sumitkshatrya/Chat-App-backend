import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import { connectDB } from "./lib/db.js";
import authRoute from "./routes/auth.route.js";
import messageRoute from "./routes/message.route.js";
import groupRoute from "./routes/group.route.js";
import conversationRoute from "./routes/conversation.route.js";
import aiRoute from "./routes/ai.route.js";
import notificationRoute from "./routes/notification.route.js";
import searchRoute from "./routes/search.route.js";
import taskRoute from "./routes/task.route.js";
import pollRoute from "./routes/poll.route.js";
import friendRoute from "./routes/friend.route.js";
import statusRoute from "./routes/status.route.js";
import reelRoute from "./routes/reel.route.js";
import discoverRoute from "./routes/discover.route.js";
import postRoute from "./routes/post.route.js";
import communityRoute from "./routes/community.route.js";
import eventRoute from "./routes/event.route.js";
import moderationRoute from "./routes/moderation.route.js";
import creatorRoute from "./routes/creator.route.js";
import { app, server } from "./lib/socket.js";

dotenv.config();

const PORT = process.env.PORT || 5001;

// Middlewares
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://chat-app-frontend-omega-sand.vercel.app",
    ],
    credentials: true,
    exposedHeaders: ["set-cookie"],
  })
);

// API Routes
app.use("/api/auth", authRoute);
app.use("/api/messages", messageRoute);
app.use("/api/groups", groupRoute);
app.use("/api/conversations", conversationRoute);
app.use("/api/ai", aiRoute);
app.use("/api/notifications", notificationRoute);
app.use("/api/search", searchRoute);
app.use("/api/tasks", taskRoute);
app.use("/api/polls", pollRoute);
app.use("/api/friends", friendRoute);
app.use("/api/status", statusRoute);
app.use("/api/reels", reelRoute);
app.use("/api/discover", discoverRoute);
app.use("/api/posts", postRoute);
app.use("/api/communities", communityRoute);
app.use("/api/events", eventRoute);
app.use("/api/moderation", moderationRoute);
app.use("/api/creator", creatorRoute);

// Start server & Connect DB
server.listen(PORT, () => {
  console.log("🚀 Server is running on Port:", PORT);
  connectDB();
});