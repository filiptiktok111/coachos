import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  userId: Schema.Types.ObjectId; // The user who receives the notification (admin)
  sourceUserId?: Schema.Types.ObjectId; // The user who triggered the notification (original user)
  type: string; // 'plan_update', 'feedback_received', 'profile_update', or 'new_user_registration'
  message: string;
  read: boolean;
  planType?: string; // 'workout', 'meal', 'supplement', 'profile', 'measurements', 'photos', 'registration', or 'progress_feedback'
  createdAt: Date;
}

const NotificationSchema: Schema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sourceUserId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  type: {
    type: String,
    required: true,
    enum: ['plan_update', 'feedback_received', 'profile_update', 'new_user_registration']
  },
  message: {
    type: String,
    required: true
  },
  read: {
    type: Boolean,
    default: false
  },
  planType: {
    type: String,
    enum: ['workout', 'meal', 'supplement', 'profile', 'measurements', 'photos', 'registration', 'progress_feedback'],
    required: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 🚀 OPTIMIZATION: Database indexes for faster queries
// Compound index for notification count queries (userId + read + planType)
NotificationSchema.index({ userId: 1, read: 1, planType: 1 });

// Index for user-specific queries
NotificationSchema.index({ userId: 1, createdAt: -1 });

// Index for cleanup queries (read notifications)
NotificationSchema.index({ read: 1, createdAt: -1 });

export default mongoose.model<INotification>('Notification', NotificationSchema); 