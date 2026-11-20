import jwt from "jsonwebtoken";
import { requireJwtSecret } from "../config.js";
import type { UserDocument } from "../models/User.js";

export const publicUser = (user: UserDocument) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  department: user.department,
  year: user.year,
  role: user.role,
  active: user.active,
  createdAt: user.createdAt
});

export const createToken = (user: UserDocument): string =>
  jwt.sign({ sub: user._id.toString() }, requireJwtSecret(), { expiresIn: "7d" });
