import { Server } from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

// Map of userId -> socketId
const userSocketMap = {}; // { userId: socketId }
// Map of userId -> user presence status
const userStatusMap = {}; // { userId: "online" | "away" | "dnd" }

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://chat-app-frontend-omega-sand.vercel.app",
    ],
    credentials: true,
  },
});

export function getReceiverSocketId(userId) {
  return userSocketMap[userId];
}

io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;
  if (userId) {
    userSocketMap[userId] = socket.id;
    userStatusMap[userId] = "online";
  }

  // Emit updated online users & presence map to everyone
  io.emit("getOnlineUsers", Object.keys(userSocketMap));
  io.emit("presence:update", userStatusMap);

  // Status Change (online, away, dnd)
  socket.on("presence:change", (status) => {
    if (userId && ["online", "away", "dnd"].includes(status)) {
      userStatusMap[userId] = status;
      io.emit("presence:update", userStatusMap);
    }
  });

  // Room Join / Leave for Conversations & Groups
  socket.on("join:conversation", (conversationId) => {
    if (conversationId) socket.join(conversationId);
  });
  socket.on("leave:conversation", (conversationId) => {
    if (conversationId) socket.leave(conversationId);
  });

  // Legacy compatibility for groups
  socket.on("join-group", (groupId) => {
    if (groupId) socket.join(groupId);
  });
  socket.on("leave-group", (groupId) => {
    if (groupId) socket.leave(groupId);
  });

  // Real-time Typing Indicators
  socket.on("typing:start", ({ conversationId, receiverId, userName }) => {
    if (conversationId) {
      socket.to(conversationId).emit("user:typing", { conversationId, userId, userName });
    } else if (receiverId) {
      const receiverSocketId = getReceiverSocketId(receiverId);
      if (receiverSocketId) io.to(receiverSocketId).emit("user:typing", { userId, userName });
    }
  });

  socket.on("typing:stop", ({ conversationId, receiverId }) => {
    if (conversationId) {
      socket.to(conversationId).emit("user:stop-typing", { conversationId, userId });
    } else if (receiverId) {
      const receiverSocketId = getReceiverSocketId(receiverId);
      if (receiverSocketId) io.to(receiverSocketId).emit("user:stop-typing", { userId });
    }
  });

  // ==========================================
  // WebRTC Audio / Video Call Signaling Events
  // ==========================================
  socket.on("call:invite", ({ receiverId, isVideoCall, callerName, callerPic }) => {
    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("call:incoming", {
        callerId: userId,
        callerName,
        callerPic,
        isVideoCall,
      });
    }
  });

  socket.on("call:accept", ({ callerId }) => {
    const callerSocketId = getReceiverSocketId(callerId);
    if (callerSocketId) {
      io.to(callerSocketId).emit("call:accepted", { acceptorId: userId });
    }
  });

  socket.on("call:reject", ({ callerId }) => {
    const callerSocketId = getReceiverSocketId(callerId);
    if (callerSocketId) {
      io.to(callerSocketId).emit("call:rejected", { rejectorId: userId });
    }
  });

  socket.on("call:offer", ({ targetId, offer }) => {
    const targetSocketId = getReceiverSocketId(targetId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("call:offer", { senderId: userId, offer });
    }
  });

  socket.on("call:answer", ({ targetId, answer }) => {
    const targetSocketId = getReceiverSocketId(targetId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("call:answer", { senderId: userId, answer });
    }
  });

  socket.on("call:ice-candidate", ({ targetId, candidate }) => {
    const targetSocketId = getReceiverSocketId(targetId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("call:ice-candidate", { senderId: userId, candidate });
    }
  });

  socket.on("call:end", ({ targetId }) => {
    const targetSocketId = getReceiverSocketId(targetId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("call:ended");
    }
  });

  // Disconnect Handler
  socket.on("disconnect", () => {
    if (userId) {
      delete userSocketMap[userId];
      delete userStatusMap[userId];
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
    io.emit("presence:update", userStatusMap);
  });
});

export { io, app, server };