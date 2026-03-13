import { Request, Response } from 'express';
import PendingReply, { IPendingReply } from '../models/PendingReply';
import Message from '../models/Message';
import User, { IUser } from '../models/User';
import mongoose from 'mongoose';
import WebSocketService from '../services/websocket.service';
import { clearUserThread, getAIUsageStats } from '../services/openai.service';

/**
 * Get pending AI replies for a specific conversation
 * GET /api/ai/pending-replies?conversationId=...
 */
export const getPendingReplies = async (req: Request, res: Response): Promise<void> => {
  try {
    const { conversationId } = req.query;
    const admin = req.user as IUser;
    
    // Validate admin role
    if (admin.role !== 'admin') {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    
    // Validate conversation ID
    if (!conversationId || typeof conversationId !== 'string') {
      res.status(400).json({ message: 'Conversation ID is required' });
      return;
    }
    
    console.log(`🤖 AI: Fetching pending replies for conversation: ${conversationId}`);
    
    // Find all pending replies for this conversation
    const pendingReplies = await PendingReply.find({
      conversationId,
      status: 'pending'
    })
    .populate('userId', 'name email')
    .populate('adminId', 'name email')
    .sort({ createdAt: 1 }); // Oldest first
    
    console.log(`📊 AI: Found ${pendingReplies.length} pending replies for conversation ${conversationId}`);
    
    res.json(pendingReplies);
  } catch (error) {
    console.error('❌ AI: Error fetching pending replies:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Approve an AI reply and send it as a real message
 * POST /api/ai/approve
 */
export const approveReply = async (req: Request, res: Response): Promise<void> => {
  try {
    const { replyId, editedText } = req.body;
    const admin = req.user as IUser;
    
    // Validate admin role
    if (admin.role !== 'admin') {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    
    // Validate request data
    if (!replyId) {
      res.status(400).json({ message: 'Reply ID is required' });
      return;
    }
    
    if (!mongoose.Types.ObjectId.isValid(replyId)) {
      res.status(400).json({ message: 'Invalid reply ID' });
      return;
    }
    
    console.log(`✅ AI: Admin ${admin._id} approving reply ${replyId}`);
    
    // Find the pending reply
    const pendingReply = await PendingReply.findById(replyId);
    if (!pendingReply) {
      res.status(404).json({ message: 'Pending reply not found' });
      return;
    }
    
    // Check if already processed
    if (pendingReply.status !== 'pending') {
      res.status(400).json({ message: `Reply already ${pendingReply.status}` });
      return;
    }
    
    // Use edited text if provided, otherwise use original AI text
    const finalText = editedText?.trim() || pendingReply.originalAiText;
    
    // Create the actual message
    const newMessage = new Message({
      sender: admin._id,      // Admin is the sender
      recipient: pendingReply.userId,  // Original user is the recipient
      content: finalText,
      read: false,
    });
    
    await newMessage.save();
    
    // Update pending reply status
    pendingReply.status = 'approved';
    pendingReply.approvedAt = new Date();
    pendingReply.editedText = editedText || undefined;
    pendingReply.finalText = finalText;
    await pendingReply.save();
    
    // Populate message for response
    const populatedMessage = await Message.findById(newMessage._id)
      .populate('sender', 'name email role')
      .populate('recipient', 'name email role');
    
    console.log(`✅ AI: Reply approved and message created: ${newMessage._id}`);
    
    // 🚀 ENHANCED: Emit WebSocket event to send message to user
    const webSocketService = req.app.get('webSocketService') as WebSocketService;
    if (webSocketService) {
      // Send message to user
      webSocketService.emitNewMessage(pendingReply.userId.toString(), populatedMessage);
      console.log(`📤 AI: Message sent to user ${pendingReply.userId}`);
      
      // Also send to admin for real-time updates
      webSocketService.emitNewMessage(admin._id.toString(), populatedMessage);
      console.log(`📤 AI: Message sent to admin ${admin._id}`);
      
      // Update contact lists
      webSocketService.emitContactUpdate(pendingReply.userId.toString());
      webSocketService.emitContactUpdate(admin._id.toString());
    }
    
    res.status(201).json({
      message: 'Reply approved and sent',
      messageId: newMessage._id,
      finalText
    });
  } catch (error) {
    console.error('❌ AI: Error approving reply:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Reject an AI reply
 * POST /api/ai/reject
 */
export const rejectReply = async (req: Request, res: Response): Promise<void> => {
  try {
    const { replyId } = req.body;
    const admin = req.user as IUser;
    
    // Validate admin role
    if (admin.role !== 'admin') {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    
    // Validate request data
    if (!replyId) {
      res.status(400).json({ message: 'Reply ID is required' });
      return;
    }
    
    if (!mongoose.Types.ObjectId.isValid(replyId)) {
      res.status(400).json({ message: 'Invalid reply ID' });
      return;
    }
    
    console.log(`❌ AI: Admin ${admin._id} rejecting reply ${replyId}`);
    
    // Find the pending reply
    const pendingReply = await PendingReply.findById(replyId);
    if (!pendingReply) {
      res.status(404).json({ message: 'Pending reply not found' });
      return;
    }
    
    // Check if already processed
    if (pendingReply.status !== 'pending') {
      res.status(400).json({ message: `Reply already ${pendingReply.status}` });
      return;
    }
    
    // Update pending reply status
    pendingReply.status = 'rejected';
    pendingReply.rejectedAt = new Date();
    await pendingReply.save();
    
    console.log(`✅ AI: Reply rejected: ${replyId}`);
    
    res.json({
      message: 'Reply rejected successfully',
      replyId
    });
  } catch (error) {
    console.error('❌ AI: Error rejecting reply:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Clear a user's Assistant thread (admin only)
 * DELETE /api/ai/thread/:userId
 */
export const clearUserThreadController = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const admin = req.user as IUser;
    
    // Validate admin role
    if (admin.role !== 'admin') {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    
    // Validate user ID
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Valid user ID is required' });
      return;
    }
    
    console.log(`🗑️ AI: Admin ${admin._id} clearing thread for user ${userId}`);
    
    // Clear the thread
    await clearUserThread(userId);
    
    console.log(`✅ AI: Thread cleared for user ${userId}`);
    
    res.json({
      message: 'User thread cleared successfully',
      userId
    });
  } catch (error) {
    console.error('❌ AI: Error clearing user thread:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get AI usage statistics (admin only)
 * GET /api/ai/stats
 */
export const getAIStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = req.user as IUser;
    
    // Validate admin role
    if (admin.role !== 'admin') {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    
    // Get stats from the service
    const stats = getAIUsageStats();
    
    console.log(`📊 AI: Stats requested by admin ${admin._id}:`, stats);
    
    res.json(stats);
  } catch (error) {
    console.error('❌ AI: Error getting stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
}; 