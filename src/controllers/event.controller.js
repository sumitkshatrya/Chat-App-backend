import Event from "../models/event.model.js";

export const createEvent = async (req, res) => {
  try {
    const { title, description, startDate, endDate, location, category } = req.body;
    const userId = req.user._id;

    const event = new Event({
      title,
      description: description || "",
      startDate,
      endDate: endDate || null,
      location: location || "Online",
      category: category || "General",
      organizer: userId,
      rsvps: [{ user: userId, status: "going" }],
    });

    await event.save();
    await event.populate("organizer", "fullName profilePic username");

    res.status(201).json(event);
  } catch (error) {
    console.error("Error in createEvent:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getEvents = async (req, res) => {
  try {
    const events = await Event.find()
      .populate("organizer", "fullName profilePic username")
      .sort({ startDate: 1 });

    res.status(200).json(events);
  } catch (error) {
    console.error("Error in getEvents:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const rsvpEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const { status = "going" } = req.body;
    const userId = req.user._id;

    const event = await Event.findById(id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const existingRsvpIndex = event.rsvps.findIndex(
      (r) => r.user.toString() === userId.toString()
    );

    if (existingRsvpIndex > -1) {
      event.rsvps[existingRsvpIndex].status = status;
    } else {
      event.rsvps.push({ user: userId, status });
    }

    await event.save();
    res.status(200).json(event);
  } catch (error) {
    console.error("Error in rsvpEvent:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

