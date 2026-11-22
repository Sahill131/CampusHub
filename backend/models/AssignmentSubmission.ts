import mongoose from "mongoose";

export interface AssignmentSubmissionDocument extends mongoose.Document {
  assignment: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId;
  content: string;
  submittedAt: Date;
}

const submissionSchema = new mongoose.Schema<AssignmentSubmissionDocument>(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 4000 },
    submittedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

const AssignmentSubmission = (mongoose.models.AssignmentSubmission as mongoose.Model<AssignmentSubmissionDocument> | undefined)
  ?? mongoose.model<AssignmentSubmissionDocument>("AssignmentSubmission", submissionSchema);

export default AssignmentSubmission;
