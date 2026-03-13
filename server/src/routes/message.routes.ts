import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.middleware';
import * as messageController from '../controllers/message.controller';

const router = Router();

// Get chat contacts
router.get('/contacts', authenticateUser, messageController.getContacts);

// Get conversation with a specific user
router.get('/:userId', authenticateUser, messageController.getConversation);

// Mark messages from a user as read
router.put('/:userId/read', authenticateUser, messageController.markAsRead);

// Send a message
router.post('/', authenticateUser, messageController.sendMessage);

export default router; 