import mongoose from "mongoose";

export interface UserDocument extends mongoose.Document {
  name: string;
  email: string;
  password: string;
  department: string;
  year: string;
  role: "student" | "faculty" | "admin";
  active: boolean;
  savedAnnouncements: mongoose.Types.ObjectId[];
  readNotifications: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    department: { type: String, default: "Undeclared", trim: true, maxlength: 80 },
    year: { type: String, default: "First year" },
    role: { type: String, enum: ["student", "faculty", "admin"], default: "student" },
    active: { type: Boolean, default: true },
    savedAnnouncements: [{ type: mongoose.Schema.Types.ObjectId, ref: "Announcement" }],
    readNotifications: [{ type: mongoose.Schema.Types.ObjectId, ref: "Notification" }]
  },
  { timestamps: true }
);

const User = (mongoose.models.User as mongoose.Model<UserDocument> | undefined)
  ?? mongoose.model<UserDocument>("User", userSchema);

export default User;
