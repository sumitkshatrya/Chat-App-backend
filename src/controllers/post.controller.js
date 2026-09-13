import Post from "../models/post.model.js";
import PostComment from "../models/postComment.model.js";
import cloudinary from "../lib/cloudinary.js";

// Create Post
export const createPost = async (req, res) => {
  try {
    const { content, media, type, privacy, tags } = req.body;
    const authorId = req.user._id;

    let processedMedia = [];
    if (media && Array.isArray(media)) {
      for (const item of media) {
        if (typeof item === "string" && item.startsWith("data:")) {
          const uploadRes = await cloudinary.uploader.upload(item, {
            resource_type: "auto",
          });
          processedMedia.push({
            url: uploadRes.secure_url,
            type: uploadRes.resource_type === "video" ? "video" : "image",
          });
        } else if (item.url) {
          processedMedia.push(item);
        }
      }
    }

    const post = new Post({
      author: authorId,
      content: content || "",
      media: processedMedia,
      type: type || (processedMedia.length > 0 ? "media" : "text"),
      privacy: privacy || "public",
      tags: tags || [],
    });

    await post.save();
    await post.populate("author", "fullName profilePic username verificationState accountType");

    res.status(201).json(post);
  } catch (error) {
    console.error("Error in createPost:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Get Feed Posts
export const getFeedPosts = async (req, res) => {
  try {
    const userId = req.user._id;
    const { filter = "all", limit = 20 } = req.query;

    let query = { privacy: { $ne: "only_me" } };
    if (filter === "personal") {
      query.author = userId;
    }

    const posts = await Post.find(query)
      .populate("author", "fullName profilePic username verificationState accountType")
      .populate("originalPost")
      .populate({
        path: "originalPost",
        populate: { path: "author", select: "fullName profilePic username" },
      })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json(posts);
  } catch (error) {
    console.error("Error in getFeedPosts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Get User Posts
export const getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;

    const posts = await Post.find({ author: userId })
      .populate("author", "fullName profilePic username verificationState accountType")
      .sort({ createdAt: -1 });

    res.status(200).json(posts);
  } catch (error) {
    console.error("Error in getUserPosts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// React to Post
export const reactToPost = async (req, res) => {
  try {
    const { id: postId } = req.params;
    const { type = "like" } = req.body;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const existingReactionIndex = post.reactions.findIndex(
      (r) => r.user.toString() === userId.toString()
    );

    if (existingReactionIndex > -1) {
      if (post.reactions[existingReactionIndex].type === type) {
        post.reactions.splice(existingReactionIndex, 1);
      } else {
        post.reactions[existingReactionIndex].type = type;
      }
    } else {
      post.reactions.push({ user: userId, type });
    }

    await post.save();
    await post.populate("author", "fullName profilePic username");

    res.status(200).json(post);
  } catch (error) {
    console.error("Error in reactToPost:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Comment on Post
export const addPostComment = async (req, res) => {
  try {
    const { id: postId } = req.params;
    const { content, parentComment } = req.body;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const comment = new PostComment({
      post: postId,
      author: userId,
      content,
      parentComment: parentComment || null,
    });

    await comment.save();
    await comment.populate("author", "fullName profilePic username");

    post.commentsCount += 1;
    await post.save();

    res.status(201).json(comment);
  } catch (error) {
    console.error("Error in addPostComment:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Get Post Comments
export const getPostComments = async (req, res) => {
  try {
    const { id: postId } = req.params;

    const comments = await PostComment.find({ post: postId })
      .populate("author", "fullName profilePic username")
      .sort({ createdAt: -1 });

    res.status(200).json(comments);
  } catch (error) {
    console.error("Error in getPostComments:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Repost
export const repostPost = async (req, res) => {
  try {
    const { id: originalPostId } = req.params;
    const { content } = req.body;
    const userId = req.user._id;

    const originalPost = await Post.findById(originalPostId);
    if (!originalPost) return res.status(404).json({ message: "Original post not found" });

    const repost = new Post({
      author: userId,
      content: content || "",
      type: "repost",
      originalPost: originalPostId,
    });

    await repost.save();

    originalPost.repostCount += 1;
    await originalPost.save();

    await repost.populate("author", "fullName profilePic username");
    await repost.populate({
      path: "originalPost",
      populate: { path: "author", select: "fullName profilePic username" },
    });

    res.status(201).json(repost);
  } catch (error) {
    console.error("Error in repostPost:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Delete Post
export const deletePost = async (req, res) => {
  try {
    const { id: postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    if (post.author.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Unauthorized to delete this post" });
    }

    await Post.findByIdAndDelete(postId);
    await PostComment.deleteMany({ post: postId });

    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    console.error("Error in deletePost:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

