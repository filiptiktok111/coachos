import { Router } from 'express';
import { authenticateUser, adminRequired } from '../middleware/auth.middleware';
import * as aiController from '../controllers/ai.controller';

const router = Router();

// Get pending AI replies for a conversation (admin only)
router.get('/pending-replies', authenticateUser, adminRequired, aiController.getPendingReplies);

// Approve an AI reply and send it as a message (admin only)
router.post('/approve', authenticateUser, adminRequired, aiController.approveReply);

// Reject an AI reply (admin only)
router.post('/reject', authenticateUser, adminRequired, aiController.rejectReply);

// Clear a user's Assistant thread (admin only)
router.delete('/thread/:userId', authenticateUser, adminRequired, aiController.clearUserThreadController);

// Get AI usage statistics (admin only)
router.get('/stats', authenticateUser, adminRequired, aiController.getAIStats);

export default router; 