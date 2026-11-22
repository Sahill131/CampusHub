import mongoose from "mongoose";

export interface NotificationDocument extends mongoose.Document {
  title: string;
  body: string;
  kind: "announcement" | "event" | "assignment" | "resource";
  target: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const notificationSchema = new mongoose.Schema<NotificationDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, maxlength: 3000 },
    kind: { type: String, enum: ["announcement", "event", "assignment", "resource"], required: true },
    target: { type: String, required: true, maxlength: 200 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

const Notification = (mongoose.models.Notification as mongoose.Model<NotificationDocument> | undefined)
  ?? mongoose.model<NotificationDocument>("Notification", notificationSchema);

export default Notification;
