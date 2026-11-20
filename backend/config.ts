import dotenv from "dotenv";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const moduleDirectory = dirname(fileURLToPath(import.meta.url));
const backendDirectory = basename(moduleDirectory) === "dist" ? dirname(moduleDirectory) : moduleDirectory;
dotenv.config({ path: resolve(backendDirectory, "../.env") });

export const port = process.env.PORT || 5000;
export const jwtSecret = process.env.JWT_SECRET;
export const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/campushub";
export const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

export function requireJwtSecret(): string {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is required. Copy .env.example to .env and set it.");
  }
  return jwtSecret;
}
