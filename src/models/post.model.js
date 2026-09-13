import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      default: "",
    },
    media: [
      {
        url: { type: String, required: true },
        type: { type: String, enum: ["image", "video"], default: "image" },
      },
    ],
    type: {
      type: String,
      enum: ["text", "media", "poll", "link", "event", "repost"],
      default: "text",
    },
    privacy: {
      type: String,
      enum: ["public", "friends", "close_friends", "only_me"],
      default: "public",
    },
    tags: [{ type: String }],
    mentionedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    reactions: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        type: {
          type: String,
          enum: ["like", "love", "laugh", "wow", "sad", "angry", "celebrate"],
          default: "like",
        },
      },
    ],
    commentsCount: {
      type: Number,
      default: 0,
    },
    repostCount: {
      type: Number,
      default: 0,
    },
    originalPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      default: null,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ privacy: 1, createdAt: -1 });

const Post = mongoose.model("Post", postSchema);
export default Post;

