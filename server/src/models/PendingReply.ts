import mongoose, { Schema, Document, Types } from 'mongoose';

// PendingReply interface for AI-generated message drafts
export interface IPendingReply extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;           // User who sent the original message
  adminId: Types.ObjectId;          // Admin who will approve/reject
  conversationId: string;           // Unique conversation identifier (userId + adminId)
  userMessage: string;              // Original user message that triggered AI
  originalAiText: string;           // Original AI-generated response
  editedText?: string;              // Admin modifications to AI response
  finalText?: string;               // Final text that will be sent to user
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  expiresAt: Date;                  // Auto-cleanup after 7 days
}

// PendingReply schema definition
const PendingReplySchema = new Schema<IPendingReply>({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  adminId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  conversationId: { 
    type: String, 
    required: true,
    index: true  // Index for fast lookups by conversation
  },
  userMessage: { 
    type: String, 
    required: true,
    trim: true 
  },
  originalAiText: { 
    type: String, 
    required: true,
    trim: true 
  },
  editedText: { 
    type: String, 
    trim: true 
  },
  finalText: { 
    type: String, 
    trim: true 
  },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected'], 
    default: 'pending',
    index: true  // Index for filtering by status
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  approvedAt: { 
    type: Date 
  },
  rejectedAt: { 
    type: Date 
  },
  expiresAt: { 
    type: Date, 
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    index: { expireAfterSeconds: 0 }  // MongoDB TTL index for auto-cleanup
  }
}, { 
  timestamps: true 
});

// Compound indexes for efficient queries
PendingReplySchema.index({ conversationId: 1, status: 1 });
PendingReplySchema.index({ adminId: 1, status: 1 });
PendingReplySchema.index({ userId: 1, status: 1 });

export default mongoose.model<IPendingReply>('PendingReply', PendingReplySchema); 