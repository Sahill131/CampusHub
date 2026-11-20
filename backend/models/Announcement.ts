import mongoose from "mongoose";
import type { UserDocument } from "./User.js";

export interface AnnouncementDocument extends mongoose.Document {
  title: string;
  body: string;
  category: "Campus" | "Academic" | "Events";
  author: mongoose.Types.ObjectId | Pick<UserDocument, "name">;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new mongoose.Schema<AnnouncementDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: ["Campus", "Academic", "Events"], default: "Campus" },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

const Announcement = (mongoose.models.Announcement as mongoose.Model<AnnouncementDocument> | undefined)
  ?? mongoose.model<AnnouncementDocument>("Announcement", announcementSchema);

export default Announcement;
