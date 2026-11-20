import jwt from "jsonwebtoken";
import { requireJwtSecret } from "../config.js";
import User from "../models/User.js";
import type { RequestHandler } from "express";

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return res.status(401).json({ message: "Please sign in to continue." });

    const payload = jwt.verify(token, requireJwtSecret());
    if (typeof payload === "string" || !payload.sub) {
      return res.status(401).json({ message: "Your session has expired. Please sign in again." });
    }
    const user = await User.findById(payload.sub);
    if (!user || !user.active) {
      return res.status(401).json({ message: "This account is unavailable. Please contact an administrator." });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: "Your session has expired. Please sign in again." });
    }
    next(error);
  }
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Administrator access is required." });
  }
  next();
};
