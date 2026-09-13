import Task from "../models/task.model.js";

// Get user tasks
export const getUserTasks = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status, priority } = req.query;

    const query = {
      $or: [{ assignee: userId }, { creator: userId }],
    };

    if (status) query.status = status;
    if (priority) query.priority = priority;

    const tasks = await Task.find(query)
      .populate("assignee", "fullName profilePic email")
      .populate("creator", "fullName profilePic")
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    console.error("Error in getUserTasks:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Create new task
export const createTask = async (req, res) => {
  try {
    const { title, description, assignee, priority, dueDate, conversationId, messageId } = req.body;
    const creatorId = req.user._id;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const newTask = new Task({
      title,
      description: description || "",
      assignee: assignee || creatorId,
      creator: creatorId,
      priority: priority || "medium",
      dueDate: dueDate || null,
      conversationId: conversationId || null,
      messageId: messageId || null,
    });

    await newTask.save();
    await newTask.populate("assignee", "fullName profilePic email");
    await newTask.populate("creator", "fullName profilePic");

    res.status(201).json(newTask);
  } catch (error) {
    console.error("Error in createTask:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Update task status / details
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, dueDate, assignee } = req.body;

    const updates = {};
    if (title) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (status) updates.status = status;
    if (priority) updates.priority = priority;
    if (dueDate) updates.dueDate = dueDate;
    if (assignee) updates.assignee = assignee;

    const updatedTask = await Task.findByIdAndUpdate(id, updates, { new: true })
      .populate("assignee", "fullName profilePic email")
      .populate("creator", "fullName profilePic");

    res.status(200).json(updatedTask);
  } catch (error) {
    console.error("Error in updateTask:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Delete task
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    await Task.findByIdAndDelete(id);
    res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("Error in deleteTask:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

