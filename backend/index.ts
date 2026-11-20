import mongoose from "mongoose";
import app from "./app.js";
import { mongoUri, port } from "./config.js";

try {
  await mongoose.connect(mongoUri);
  app.listen(port, () => console.log(`CampusHub API running at http://localhost:${port}`));
} catch (error: unknown) {
  console.error("Could not connect to MongoDB:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
