import mongoose, { Schema, Document, Types } from 'mongoose';

// Attachment interface
export interface IAttachment {
  url: string;
  fileName: string;
  fileType: string;
}

// Progress feedback interface
export interface IProgressFeedback extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  userName: string;
  feedback: string;
  attachments: IAttachment[];
  createdAt: Date;
  read: boolean;
}

// Progress feedback schema
const ProgressFeedbackSchema = new Schema<IProgressFeedback>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true },
  feedback: { type: String, required: true, trim: true },
  attachments: [{
    url: { type: String, required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, required: true }
  }],
  createdAt: { type: Date, default: Date.now },
  read: { type: Boolean, default: false }
});

// Index for efficient queries
ProgressFeedbackSchema.index({ userId: 1, createdAt: -1 });
ProgressFeedbackSchema.index({ createdAt: -1 });
ProgressFeedbackSchema.index({ read: 1 });

export default mongoose.model<IProgressFeedback>('ProgressFeedback', ProgressFeedbackSchema); 