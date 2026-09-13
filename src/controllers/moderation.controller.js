import Report from "../models/report.model.js";
import User from "../models/user.model.js";
import Post from "../models/post.model.js";
import Reel from "../models/reel.model.js";

export const createReport = async (req, res) => {
  try {
    const { targetType, targetId, reason, details } = req.body;
    const userId = req.user._id;

    const report = new Report({
      reporter: userId,
      targetType,
      targetId,
      reason,
      details: details || "",
    });

    await report.save();
    res.status(201).json({ message: "Report submitted successfully", report });
  } catch (error) {
    console.error("Error in createReport:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("reporter", "fullName email username")
      .sort({ createdAt: -1 });

    res.status(200).json(reports);
  } catch (error) {
    console.error("Error in getReports:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const report = await Report.findById(id);
    if (!report) return res.status(404).json({ message: "Report not found" });

    if (status) report.status = status;
    if (adminNotes) report.adminNotes = adminNotes;

    await report.save();
    res.status(200).json(report);
  } catch (error) {
    console.error("Error in updateReportStatus:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAdminMetrics = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments();
    const totalReels = await Reel.countDocuments();
    const pendingReports = await Report.countDocuments({ status: "pending" });

    res.status(200).json({
      totalUsers,
      totalPosts,
      totalReels,
      pendingReports,
      systemHealth: "Operational",
      activeDAU: totalUsers > 0 ? Math.ceil(totalUsers * 0.75) : 0,
    });
  } catch (error) {
    console.error("Error in getAdminMetrics:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

