import mongoose from "mongoose";
import type { UserDocument } from "./User.js";

export interface ResourceDocument extends mongoose.Document {
  title: string;
  description: string;
  course: string;
  url: string;
  createdBy: mongoose.Types.ObjectId | Pick<UserDocument, "name">;
  createdAt: Date;
}

const resourceSchema = new mongoose.Schema<ResourceDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    course: { type: String, required: true, trim: true, maxlength: 100 },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

const Resource = (mongoose.models.Resource as mongoose.Model<ResourceDocument> | undefined)
  ?? mongoose.model<ResourceDocument>("Resource", resourceSchema);

export default Resource;
