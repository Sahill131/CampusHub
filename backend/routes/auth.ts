import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { createToken, publicUser } from "../utils/auth.js";

interface RegistrationBody {
  name?: string;
  email?: string;
  password?: string;
  department?: string;
  year?: string;
}

interface LoginBody {
  email?: string;
  password?: string;
}

const router = Router();

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, department, year } = req.body as RegistrationBody;
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      res.status(400).json({ message: "Name, email, and password are required." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ message: "Password must be at least 8 characters." });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      department: department?.trim() || "Undeclared",
      year: year || "First year",
      role: "student"
    });
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body as LoginBody;
    if (typeof email !== "string" || !email || typeof password !== "string" || !password) {
      res.status(400).json({ message: "Email and password are required." });
      return;
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user || !user.active || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({ message: "Email or password is incorrect." });
      return;
    }
    res.json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
