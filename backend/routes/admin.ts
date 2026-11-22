import { Router } from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Announcement from "../models/Announcement.js";
import Assignment from "../models/Assignment.js";
import AttendanceSession from "../models/AttendanceSession.js";
import Event from "../models/Event.js";
import Resource from "../models/Resource.js";
import User from "../models/User.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { publicUser } from "../utils/auth.js";
import type { FilterQuery } from "mongoose";
import type { UserDocument } from "../models/User.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/summary", async (_req, res, next) => {
  try {
    const [totalStudents, activeStudents, totalFaculty, announcementCount, eventCount, assignmentCount, resourceCount, attendanceSessionCount, departmentRows] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "student", active: true }),
      User.countDocuments({ role: "faculty" }),
      Announcement.countDocuments(),
      Event.countDocuments(),
      Assignment.countDocuments(),
      Resource.countDocuments(),
      AttendanceSession.countDocuments(),
      User.aggregate([
        { $match: { role: "student" } },
        { $group: { _id: "$department", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ])
    ]);
    res.json({
      totalStudents,
      activeStudents,
      totalFaculty,
      announcementCount,
      eventCount,
      assignmentCount,
      resourceCount,
      attendanceSessionCount,
      departments: departmentRows.map(({ _id, count }) => ({ name: _id, count }))
    });
  } catch (error) {
    next(error);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const search = (req.query.search || "").toString().trim().slice(0, 100);
    const filter: FilterQuery<UserDocument> = { role: { $in: ["student", "faculty"] } };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { department: { $regex: escaped, $options: "i" } }
      ];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ users: users.map(publicUser) });
  } catch (error) {
    next(error);
  }
});

router.patch("/users/:id/status", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: "Invalid user ID." });
      return;
    }
    if (typeof req.body.active !== "boolean") {
      res.status(400).json({ message: "Active status must be true or false." });
      return;
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: { $in: ["student", "faculty"] } },
      { active: req.body.active },
      { new: true, runValidators: true }
    );
    if (!user) {
      res.status(404).json({ message: "Campus member not found." });
      return;
    }
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.post("/faculty", async (req, res, next) => {
  try {
    const { name, email, password, department } = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      department?: unknown;
    };
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim()
      || typeof password !== "string" || password.length < 8
      || typeof department !== "string" || !department.trim()) {
      res.status(400).json({ message: "Name, email, department, and a password of at least 8 characters are required." });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }
    const faculty = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      department: department.trim(),
      year: "Staff",
      role: "faculty"
    });
    res.status(201).json({ user: publicUser(faculty) });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }
    next(error);
  }
});

export default router;
