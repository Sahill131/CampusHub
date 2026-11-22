import { Router } from "express";
import mongoose from "mongoose";
import Announcement from "../models/Announcement.js";
import Assignment from "../models/Assignment.js";
import AssignmentSubmission from "../models/AssignmentSubmission.js";
import AttendanceSession from "../models/AttendanceSession.js";
import Event from "../models/Event.js";
import Notification from "../models/Notification.js";
import Resource from "../models/Resource.js";
import User from "../models/User.js";
import { requireAuth, requireFaculty } from "../middleware/auth.js";
import { publishNotification } from "../utils/notifications.js";

const router = Router();
router.use(requireAuth);

function isText(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= maximum;
}

function canManage(createdBy: { toString(): string }, user: { _id: mongoose.Types.ObjectId; role: string }): boolean {
  return user.role === "admin" || createdBy.toString() === user._id.toString();
}

function searchRegex(value: unknown): RegExp | null {
  if (typeof value !== "string" || !value.trim()) return null;
  return new RegExp(value.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}

router.get("/events", async (req, res, next) => {
  try {
    const search = searchRegex(req.query.search);
    const events = await Event.find(search ? { $or: [{ title: search }, { description: search }, { location: search }] } : {})
      .sort({ startsAt: 1 })
      .limit(100)
      .populate("createdBy", "name");
    res.json({ events });
  } catch (error) {
    next(error);
  }
});

router.post("/events", requireFaculty, async (req, res, next) => {
  try {
    const { title, description, location, startsAt } = req.body as Record<string, unknown>;
    const date = typeof startsAt === "string" ? new Date(startsAt) : new Date(Number.NaN);
    if (!isText(title, 120) || !isText(description, 2000) || !isText(location, 160) || Number.isNaN(date.getTime())) {
      return void res.status(400).json({ message: "Add a title, description, location, and valid event date." });
    }
    const event = await Event.create({ title: title.trim(), description: description.trim(), location: location.trim(), startsAt: date, createdBy: req.user._id });
    await event.populate("createdBy", "name");
    await publishNotification({ title: event.title, body: event.description, kind: "event", target: "/campus?tab=events" }, req.user);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
});

router.delete("/events/:id", requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid event ID." });
    const event = await Event.findById(req.params.id);
    if (!event) return void res.status(404).json({ message: "Event not found." });
    if (!canManage(event.createdBy, req.user)) return void res.status(403).json({ message: "You can only remove events you created." });
    await event.deleteOne();
    res.json({ message: "Event removed." });
  } catch (error) {
    next(error);
  }
});

router.get("/assignments", async (req, res, next) => {
  try {
    const assignments = await Assignment.find().sort({ dueAt: 1 }).limit(100).populate("createdBy", "name");
    const mySubmissions = req.user.role === "student"
      ? await AssignmentSubmission.find({ student: req.user._id }).select("assignment content submittedAt")
      : [];
    res.json({ assignments, mySubmissions });
  } catch (error) {
    next(error);
  }
});

router.post("/assignments", requireFaculty, async (req, res, next) => {
  try {
    const { title, description, course, dueAt } = req.body as Record<string, unknown>;
    const date = typeof dueAt === "string" ? new Date(dueAt) : new Date(Number.NaN);
    if (!isText(title, 120) || !isText(description, 3000) || !isText(course, 100) || Number.isNaN(date.getTime())) {
      return void res.status(400).json({ message: "Add a title, description, course, and valid due date." });
    }
    const assignment = await Assignment.create({ title: title.trim(), description: description.trim(), course: course.trim(), dueAt: date, createdBy: req.user._id });
    await assignment.populate("createdBy", "name");
    await publishNotification({ title: `New assignment: ${assignment.title}`, body: assignment.description, kind: "assignment", target: "/campus?tab=assignments" }, req.user);
    res.status(201).json({ assignment });
  } catch (error) {
    next(error);
  }
});

router.post("/assignments/:id/submissions", async (req, res, next) => {
  try {
    if (req.user.role !== "student") return void res.status(403).json({ message: "Only students can submit assignments." });
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid assignment ID." });
    if (!isText(req.body.content, 4000)) return void res.status(400).json({ message: "Enter your submission before saving." });
    if (!await Assignment.exists({ _id: req.params.id })) return void res.status(404).json({ message: "Assignment not found." });
    const submission = await AssignmentSubmission.findOneAndUpdate(
      { assignment: req.params.id, student: req.user._id },
      { content: req.body.content.trim(), submittedAt: new Date() },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json({ submission });
  } catch (error) {
    next(error);
  }
});

router.get("/assignments/:id/submissions", requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid assignment ID." });
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return void res.status(404).json({ message: "Assignment not found." });
    if (!canManage(assignment.createdBy, req.user)) return void res.status(403).json({ message: "You can only review submissions for your assignments." });
    const submissions = await AssignmentSubmission.find({ assignment: assignment._id }).sort({ submittedAt: -1 }).populate("student", "name email department");
    res.json({ submissions });
  } catch (error) {
    next(error);
  }
});

router.delete("/assignments/:id", requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid assignment ID." });
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return void res.status(404).json({ message: "Assignment not found." });
    if (!canManage(assignment.createdBy, req.user)) return void res.status(403).json({ message: "You can only remove assignments you created." });
    await Promise.all([assignment.deleteOne(), AssignmentSubmission.deleteMany({ assignment: assignment._id })]);
    res.json({ message: "Assignment removed." });
  } catch (error) {
    next(error);
  }
});

router.get("/resources", async (req, res, next) => {
  try {
    const search = searchRegex(req.query.search);
    const resources = await Resource.find(search ? { $or: [{ title: search }, { description: search }, { course: search }] } : {})
      .sort({ createdAt: -1 }).limit(100).populate("createdBy", "name");
    res.json({ resources });
  } catch (error) {
    next(error);
  }
});

router.post("/resources", requireFaculty, async (req, res, next) => {
  try {
    const { title, description, course, url } = req.body as Record<string, unknown>;
    if (!isText(title, 120) || !isText(description, 2000) || !isText(course, 100) || !isText(url, 2048)) {
      return void res.status(400).json({ message: "Add a title, description, course, and resource URL." });
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url.trim());
    } catch {
      return void res.status(400).json({ message: "Enter a valid http or https resource URL." });
    }
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return void res.status(400).json({ message: "Resource links must use http or https." });
    }
    const resource = await Resource.create({ title: title.trim(), description: description.trim(), course: course.trim(), url: parsedUrl.toString(), createdBy: req.user._id });
    await resource.populate("createdBy", "name");
    await publishNotification({ title: `New resource: ${resource.title}`, body: resource.description, kind: "resource", target: "/campus?tab=resources" }, req.user);
    res.status(201).json({ resource });
  } catch (error) {
    next(error);
  }
});

router.delete("/resources/:id", requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid resource ID." });
    const resource = await Resource.findById(req.params.id);
    if (!resource) return void res.status(404).json({ message: "Resource not found." });
    if (!canManage(resource.createdBy, req.user)) return void res.status(403).json({ message: "You can only remove resources you added." });
    await resource.deleteOne();
    res.json({ message: "Resource removed." });
  } catch (error) {
    next(error);
  }
});

router.get("/attendance", async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : req.user.role === "faculty" ? { createdBy: req.user._id } : {};
    const sessions = await AttendanceSession.find(filter).sort({ heldAt: -1 }).limit(100).populate("createdBy", "name");
    if (req.user.role === "student") {
      return void res.json({
        sessions: sessions.map((session) => ({
          _id: session._id,
          title: session.title,
          course: session.course,
          heldAt: session.heldAt,
          status: session.records.find((record) => record.student.toString() === req.user._id.toString())?.status ?? null
        }))
      });
    }
    res.json({ sessions: sessions.map((session) => ({
      _id: session._id,
      title: session.title,
      course: session.course,
      heldAt: session.heldAt,
      createdBy: session.createdBy,
      recordCount: session.records.length,
      presentCount: session.records.filter((record) => record.status === "present").length
    })) });
  } catch (error) {
    next(error);
  }
});

router.post("/attendance", requireFaculty, async (req, res, next) => {
  try {
    const { title, course, heldAt } = req.body as Record<string, unknown>;
    const date = typeof heldAt === "string" ? new Date(heldAt) : new Date(Number.NaN);
    if (!isText(title, 120) || !isText(course, 100) || Number.isNaN(date.getTime())) {
      return void res.status(400).json({ message: "Add a title, course, and valid class date." });
    }
    const session = await AttendanceSession.create({ title: title.trim(), course: course.trim(), heldAt: date, createdBy: req.user._id });
    await session.populate("createdBy", "name");
    res.status(201).json({ session });
  } catch (error) {
    next(error);
  }
});

router.get("/attendance/:id/roster", requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid attendance session ID." });
    const session = await AttendanceSession.findById(req.params.id);
    if (!session) return void res.status(404).json({ message: "Attendance session not found." });
    if (!canManage(session.createdBy, req.user)) return void res.status(403).json({ message: "You can only manage your own attendance sessions." });
    const students = await User.find({
      role: "student",
      active: true,
      department: { $regex: `^${session.course.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
    }).sort({ name: 1 }).select("name email department");
    res.json({
      students: students.map((student) => ({
        id: student._id,
        name: student.name,
        email: student.email,
        status: session.records.find((record) => record.student.toString() === student._id.toString())?.status ?? "unmarked"
      }))
    });
  } catch (error) {
    next(error);
  }
});

router.put("/attendance/:id/records", requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid attendance session ID." });
    const { studentId, status } = req.body as Record<string, unknown>;
    if (typeof studentId !== "string" || !mongoose.isValidObjectId(studentId) || !["present", "absent", "late"].includes(String(status))) {
      return void res.status(400).json({ message: "Choose a valid student and attendance status." });
    }
    const session = await AttendanceSession.findById(req.params.id);
    if (!session) return void res.status(404).json({ message: "Attendance session not found." });
    if (!canManage(session.createdBy, req.user)) return void res.status(403).json({ message: "You can only manage your own attendance sessions." });
    const student = await User.findOne({ _id: studentId, role: "student", active: true, department: { $regex: `^${session.course.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
    if (!student) return void res.status(404).json({ message: "Active student in this course was not found." });
    const existing = session.records.find((record) => record.student.toString() === student._id.toString());
    if (existing) existing.status = status as "present" | "absent" | "late";
    else session.records.push({ student: student._id, status: status as "present" | "absent" | "late" });
    await session.save();
    res.json({ status });
  } catch (error) {
    next(error);
  }
});

router.delete("/attendance/:id", requireFaculty, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid attendance session ID." });
    const session = await AttendanceSession.findById(req.params.id);
    if (!session) return void res.status(404).json({ message: "Attendance session not found." });
    if (!canManage(session.createdBy, req.user)) return void res.status(403).json({ message: "You can only remove your own attendance sessions." });
    await session.deleteOne();
    res.json({ message: "Attendance session removed." });
  } catch (error) {
    next(error);
  }
});

router.get("/notifications", async (req, res, next) => {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 }).limit(50).populate("createdBy", "name");
    const readIds = new Set(req.user.readNotifications.map((id) => id.toString()));
    res.json({ notifications: notifications.map((item) => ({
      _id: item._id,
      title: item.title,
      body: item.body,
      kind: item.kind,
      target: item.target,
      createdAt: item.createdAt,
      read: readIds.has(item._id.toString())
    })) });
  } catch (error) {
    next(error);
  }
});

router.put("/notifications/:id/read", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return void res.status(400).json({ message: "Invalid notification ID." });
    if (!await Notification.exists({ _id: req.params.id })) return void res.status(404).json({ message: "Notification not found." });
    await req.user.updateOne({ $addToSet: { readNotifications: req.params.id } });
    res.json({ read: true });
  } catch (error) {
    next(error);
  }
});

router.get("/faculty/summary", requireFaculty, async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { createdBy: req.user._id };
    const [announcements, events, assignments, resources, attendanceSessions] = await Promise.all([
      Announcement.countDocuments({ author: req.user.role === "admin" ? { $exists: true } : req.user._id }),
      Event.countDocuments(filter),
      Assignment.countDocuments(filter),
      Resource.countDocuments(filter),
      AttendanceSession.countDocuments(filter)
    ]);
    res.json({ announcements, events, assignments, resources, attendanceSessions });
  } catch (error) {
    next(error);
  }
});

export default router;
