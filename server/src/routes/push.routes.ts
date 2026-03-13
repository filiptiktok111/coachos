import { Router } from 'express';
import * as pushController from '../controllers/push.controller';
import { authenticateUser } from '../middleware/auth.middleware';

const router = Router();

// All push routes require authentication
router.post('/subscribe', authenticateUser, pushController.subscribe);
router.post('/unsubscribe', authenticateUser, pushController.unsubscribe);

export default router;
