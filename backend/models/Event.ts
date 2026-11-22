import mongoose from "mongoose";
import type { UserDocument } from "./User.js";

export interface EventDocument extends mongoose.Document {
  title: string;
  description: string;
  location: string;
  startsAt: Date;
  createdBy: mongoose.Types.ObjectId | Pick<UserDocument, "name">;
  createdAt: Date;
}

const eventSchema = new mongoose.Schema<EventDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    location: { type: String, required: true, trim: true, maxlength: 160 },
    startsAt: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

const Event = (mongoose.models.Event as mongoose.Model<EventDocument> | undefined)
  ?? mongoose.model<EventDocument>("Event", eventSchema);

export default Event;
