import { Router } from "express";
import mongoose from "mongoose";
import Announcement from "../models/Announcement.js";
import Notification from "../models/Notification.js";
import { requireFaculty, requireAuth } from "../middleware/auth.js";

interface AnnouncementBody {
  title?: string;
  body?: string;
  category?: string;
}

const router = Router();

router.get("/saved", requireAuth, async (req, res, next) => {
  try {
    const announcements = await Announcement.find({ _id: { $in: req.user.savedAnnouncements } })
      .sort({ createdAt: -1 })
      .populate("author", "name");
    res.json({ announcements });
  } catch (error) {
    next(error);
  }
});

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const announcements = await Announcement.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("author", "name");
    res.json({
      announcements,
      savedAnnouncementIds: req.user.savedAnnouncements.map((id) => id.toString())
    });
  } catch (error) {
    next(error);
  }
});

router.put("/:id/saved", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: "Invalid announcement ID." });
      return;
    }
    const announcementExists = await Announcement.exists({ _id: req.params.id });
    if (!announcementExists) {
      res.status(404).json({ message: "Announcement not found." });
      return;
    }

    await req.user.updateOne({ $addToSet: { savedAnnouncements: req.params.id } });
    res.json({ saved: true });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id/saved", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: "Invalid announcement ID." });
      return;
    }
    await req.user.updateOne({ $pull: { savedAnnouncements: req.params.id } });
    res.json({ saved: false });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireAuth, requireFaculty, async (req, res, next) => {
  try {
    const { title, body, category } = req.body as AnnouncementBody;
    if (typeof title !== "string" || !title.trim() || typeof body !== "string" || !body.trim()) {
      res.status(400).json({ message: "Title and announcement details are required." });
      return;
    }
    const announcement = await Announcement.create({
      title: title.trim(),
      body: body.trim(),
      category: category && ["Campus", "Academic", "Events"].includes(category) ? category : "Campus",
      author: req.user._id
    });
    await Notification.create({
      title: announcement.title,
      body: announcement.body,
      kind: "announcement",
      target: "/dashboard",
      createdBy: req.user._id
    });
    await announcement.populate<{ author: { name: string } }>("author", "name");
    res.status(201).json({ announcement });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", requireAuth, requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: "Invalid announcement ID." });
      return;
    }
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      res.status(404).json({ message: "Announcement not found." });
      return;
    }
    if (req.user.role !== "admin" && announcement.author.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: "You can only delete announcements you published." });
      return;
    }
    await announcement.deleteOne();
    res.json({ message: "Announcement deleted." });
  } catch (error) {
    next(error);
  }
});

export default router;
