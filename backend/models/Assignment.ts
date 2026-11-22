import mongoose from "mongoose";
import type { UserDocument } from "./User.js";

export interface AssignmentDocument extends mongoose.Document {
  title: string;
  description: string;
  course: string;
  dueAt: Date;
  createdBy: mongoose.Types.ObjectId | Pick<UserDocument, "name">;
  createdAt: Date;
}

const assignmentSchema = new mongoose.Schema<AssignmentDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    course: { type: String, required: true, trim: true, maxlength: 100 },
    dueAt: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

const Assignment = (mongoose.models.Assignment as mongoose.Model<AssignmentDocument> | undefined)
  ?? mongoose.model<AssignmentDocument>("Assignment", assignmentSchema);

export default Assignment;
