import { Router } from "express";
import mongoose from "mongoose";
import Announcement from "../models/Announcement.js";
import User from "../models/User.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { publicUser } from "../utils/auth.js";
import type { FilterQuery } from "mongoose";
import type { UserDocument } from "../models/User.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/summary", async (_req, res, next) => {
  try {
    const [totalStudents, activeStudents, announcementCount, departmentRows] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "student", active: true }),
      Announcement.countDocuments(),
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
      announcementCount,
      departments: departmentRows.map(({ _id, count }) => ({ name: _id, count }))
    });
  } catch (error) {
    next(error);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const search = (req.query.search || "").toString().trim().slice(0, 100);
    const filter: FilterQuery<UserDocument> = { role: "student" };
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
      return res.status(400).json({ message: "Invalid user ID." });
    }
    if (typeof req.body.active !== "boolean") {
      return res.status(400).json({ message: "Active status must be true or false." });
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: "student" },
      { active: req.body.active },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ message: "Student not found." });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

export default router;
