import mongoose, { Document, Schema } from 'mongoose';

export interface IAttachment {
  url: string;
  fileName: string;
  fileType: string;
}

export interface IPlanFeedback extends Document {
  userId: Schema.Types.ObjectId;
  userName: string;
  planType: string;
  feedback: string;
  attachments: IAttachment[];
  createdAt: Date;
  read: boolean;
}

const PlanFeedbackSchema: Schema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  planType: {
    type: String,
    required: true,
    enum: ['workout', 'meal', 'supplement']
  },
  feedback: {
    type: String,
    required: true
  },
  attachments: [{
    url: { type: String, required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, required: true }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  read: {
    type: Boolean,
    default: false
  }
});

export default mongoose.model<IPlanFeedback>('PlanFeedback', PlanFeedbackSchema); 