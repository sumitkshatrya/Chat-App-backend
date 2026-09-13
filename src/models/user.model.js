import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    username: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    profilePic: {
      type: String,
      default: "",
    },
    coverPic: {
      type: String,
      default: "",
    },
    bio: {
      type: String,
      default: "Hey there! I am using NEXUS Connect.",
      maxlength: 250,
    },
    website: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      default: "",
    },
    pronouns: {
      type: String,
      default: "",
    },
    accountType: {
      type: String,
      enum: ["personal", "creator", "business"],
      default: "personal",
    },
    verificationState: {
      type: String,
      enum: ["unverified", "verified", "creator_verified", "business_verified"],
      default: "unverified",
    },
    status: {
      type: String,
      enum: ["online", "away", "dnd", "offline"],
      default: "offline",
    },
    customStatus: {
      type: String,
      default: "",
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    closeFriends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    notificationSettings: {
      emailAlerts: { type: Boolean, default: true },
      soundEnabled: { type: Boolean, default: true },
      desktopNotifs: { type: Boolean, default: true },
    },
    theme: {
      type: String,
      default: "dark",
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;