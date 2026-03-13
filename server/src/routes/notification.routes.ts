import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.middleware';
import * as notificationController from '../controllers/notification.controller';

const router = Router();

// Get all notifications with pagination (for notifications page)
// NOTE: This route MUST come before /:userId to avoid being caught by that pattern
router.get('/:userId/all', authenticateUser, notificationController.getAllNotificationsPaginated);

// Count unread notifications
router.get('/:userId/count', authenticateUser, notificationController.countUnreadNotifications);

// Mark notifications as read
router.put('/:userId/read', authenticateUser, notificationController.markNotificationsAsRead);
router.post('/:userId/mark-read', authenticateUser, notificationController.markNotificationsAsRead);

// Get user's notifications (basic, no pagination)
// NOTE: This must come AFTER more specific routes like /all and /count
router.get('/:userId', authenticateUser, notificationController.getUserNotifications);

// Delete notifications
router.delete('/:userId', authenticateUser, notificationController.deleteNotifications);

export default router;