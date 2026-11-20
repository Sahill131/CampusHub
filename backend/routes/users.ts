import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { publicUser } from "../utils/auth.js";

interface ProfileUpdateBody {
  name?: string;
  department?: string;
  year?: string;
}

const router = Router();

router.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const { name, department, year } = req.body as ProfileUpdateBody;
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) return res.status(400).json({ message: "Name cannot be empty." });
      req.user.name = name.trim();
    }
    if (department !== undefined) {
      if (typeof department !== "string") return res.status(400).json({ message: "Department must be text." });
      req.user.department = department.trim();
    }
    if (year !== undefined) req.user.year = year;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (error) {
    next(error);
  }
});

export default router;
