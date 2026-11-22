import mongoose from "mongoose";

interface AttendanceRecord {
  student: mongoose.Types.ObjectId;
  status: "present" | "absent" | "late";
}

export interface AttendanceSessionDocument extends mongoose.Document {
  title: string;
  course: string;
  heldAt: Date;
  createdBy: mongoose.Types.ObjectId;
  records: AttendanceRecord[];
  createdAt: Date;
}

const attendanceRecordSchema = new mongoose.Schema<AttendanceRecord>(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["present", "absent", "late"], required: true }
  },
  { _id: false }
);

const attendanceSessionSchema = new mongoose.Schema<AttendanceSessionDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    course: { type: String, required: true, trim: true, maxlength: 100 },
    heldAt: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    records: { type: [attendanceRecordSchema], default: [] }
  },
  { timestamps: true }
);

const AttendanceSession = (mongoose.models.AttendanceSession as mongoose.Model<AttendanceSessionDocument> | undefined)
  ?? mongoose.model<AttendanceSessionDocument>("AttendanceSession", attendanceSessionSchema);

export default AttendanceSession;
