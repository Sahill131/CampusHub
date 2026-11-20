import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "./models/User.js";
import { mongoUri } from "./config.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file before seeding.");
}
if (ADMIN_PASSWORD.length < 12) {
  throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
}

try {
  await mongoose.connect(mongoUri);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "admin";
    existing.active = true;
    if (ADMIN_NAME) existing.name = ADMIN_NAME;
    existing.password = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await existing.save();
  } else {
    await User.create({
      name: ADMIN_NAME || "CampusHub Admin",
      email,
      password: await bcrypt.hash(ADMIN_PASSWORD, 12),
      department: "Administration",
      year: "Staff",
      role: "admin"
    });
  }
  console.log(`Admin account ready: ${email}`);
} finally {
  await mongoose.disconnect();
}
