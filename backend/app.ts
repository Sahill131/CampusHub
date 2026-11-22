import cors from "cors";
import express from "express";
import type { ErrorRequestHandler } from "express";
import { clientUrl, requireJwtSecret } from "./config.js";
import adminRoutes from "./routes/admin.js";
import announcementRoutes from "./routes/announcements.js";
import authRoutes from "./routes/auth.js";
import campusRoutes from "./routes/campus.js";
import userRoutes from "./routes/users.js";

requireJwtSecret();

const app = express();

app.use(cors({ origin: clientUrl }));
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/campus", campusRoutes);
app.use("/api/admin", adminRoutes);

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  if (error instanceof Error && error.name === "ValidationError") {
    res.status(400).json({ message: "Please check the provided information." });
    return;
  }
  res.status(500).json({ message: "Something went wrong. Please try again." });
};

app.use(errorHandler);

export default app;

