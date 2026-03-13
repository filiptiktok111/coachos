import { Router } from 'express';
import { authenticateUser, adminRequired } from '../middleware/auth.middleware';
import * as userController from '../controllers/user.controller';
import WebSocketService from '../services/websocket.service';
import { feedbackUpload } from '../config/cloudinary';
import { Request, Response } from 'express';
import { IUser } from '../models/User';
import User from '../models/User';

const router = Router();

// Get all users (admin only)
router.get('/', authenticateUser, adminRequired, userController.getAllUsers);

// Get all admin users
router.get('/admins', authenticateUser, userController.getAdminUsers);

// Get plan feedback (admin only)
router.get('/feedback', authenticateUser, adminRequired, userController.getPlanFeedback);

// Get progress feedback (admin only)
router.get('/progress-feedback', authenticateUser, adminRequired, userController.getProgressFeedback);

// Check subscription status for current user (SIMPLIFIED - database only)
router.get('/subscription-status', authenticateUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = req.user as IUser;

    // Admin users always have access
    if (authUser.role === 'admin') {
      res.json({
        isActive: true,
        subscriptionStatus: 'admin',
        daysRemaining: 999,
      });
      return;
    }

    // Check if user has subscription end date
    if (!authUser.subscriptionEndDate) {
      // No subscription end date means trial or needs setup
      res.json({
        isActive: false,
        subscriptionStatus: authUser.subscriptionStatus || 'trial',
        daysRemaining: 0,
      });
      return;
    }

    // Calculate days remaining (simplified - database only)
    const now = new Date();
    const endDate = new Date(authUser.subscriptionEndDate);
    const timeDiff = endDate.getTime() - now.getTime();
    const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));

    // Auto-expire if needed (simplified logic)
    const hasExpired = endDate <= now;
    let currentSubscriptionStatus = authUser.subscriptionStatus;

    if (hasExpired && authUser.subscriptionStatus === 'active') {
      // Automatically mark subscription as expired
      console.log(`📅 Auto-expiring subscription for user ${authUser._id} (ended ${endDate.toISOString()})`);

      await User.findByIdAndUpdate(authUser._id, {
        subscriptionStatus: 'expired'
      });

      currentSubscriptionStatus = 'expired';
    }

    // Determine if subscription is active (simplified)
    const isActive = daysRemaining > 0 && (currentSubscriptionStatus === 'active' || currentSubscriptionStatus === 'cancelled');

    res.json({
      isActive,
      subscriptionStatus: currentSubscriptionStatus || 'expired',
      daysRemaining: Math.max(0, daysRemaining),
      subscriptionEndDate: authUser.subscriptionEndDate,
      cancelAtPeriodEnd: authUser.cancelAtPeriodEnd || false,
      cancelledAt: authUser.cancelledAt || null
    });
  } catch (error) {
    console.error('Check subscription status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Cancel user's own subscription (SIMPLIFIED - no Stripe subscription management)
router.post('/cancel-subscription', authenticateUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = req.user as IUser;

    // Admin users cannot cancel their subscription through this endpoint
    if (authUser.role === 'admin') {
      res.status(400).json({ error: 'Admin accounts cannot be cancelled through this endpoint' });
      return;
    }

    // Check if user has an active subscription
    if (!authUser.subscriptionEndDate) {
      res.status(400).json({ error: 'No active subscription to cancel' });
      return;
    }

    const now = new Date();
    const endDate = new Date(authUser.subscriptionEndDate);

    if (endDate <= now) {
      res.status(400).json({ error: 'Subscription has already expired' });
      return;
    }

    // Check if already cancelled
    if (authUser.subscriptionStatus === 'cancelled') {
      res.status(400).json({ error: 'Subscription is already cancelled' });
      return;
    }

    // SIMPLIFIED: Just mark as cancelled in database (no Stripe subscription management)
    // User keeps access until their subscriptionEndDate
    const updatedUser = await User.findByIdAndUpdate(
      authUser._id,
      {
        subscriptionStatus: 'cancelled', // Mark as cancelled but keep access until end date
        cancelledAt: new Date(),
        cancelAtPeriodEnd: true
      },
      { new: true }
    );

    if (!updatedUser) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    console.log('✅ User subscription cancelled:', {
      userId: authUser._id,
      email: authUser.email,
      cancelledAt: new Date(),
      remainsActiveUntil: authUser.subscriptionEndDate
    });

    res.json({
      message: 'Subscription cancelled successfully. You will retain access until your current period ends.',
      subscription: {
        status: 'cancelled',
        remainsActiveUntil: authUser.subscriptionEndDate,
        daysRemaining: Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 3600 * 24)),
        cancelledAt: new Date(),
        note: 'Your subscription will not auto-renew. You can resubscribe anytime before expiration.'
      }
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

// Submit user's plan feedback (with optional file attachment)
router.post('/:id/feedback', authenticateUser, feedbackUpload.single('attachment'), userController.handlePlanFeedback);

// Submit user's progress feedback (with optional file attachment)
router.post('/:id/progress-feedback', authenticateUser, feedbackUpload.single('attachment'), userController.handleProgressFeedback);

// Get user's own feedback for a specific plan type
router.get('/:id/feedback/:planType', authenticateUser, userController.getUserFeedback);

// Get user's own progress feedback
router.get('/:id/progress-feedback/list', authenticateUser, userController.getUserProgressFeedback);

// Get user by ID
router.get('/:id', authenticateUser, userController.getUserById);

// Promote user to admin
router.put('/:id/promote', authenticateUser, adminRequired, userController.promoteToAdmin);

// Update user plan (workout, meal, supplement)
router.put('/:id/plan', authenticateUser, userController.updateUserPlan);

// Update user profile (name, email, fitness goals)
router.put('/:id/profile', authenticateUser, userController.updateUserProfile);

// Update user AI group (admin only)
router.put('/:id/ai-group', authenticateUser, adminRequired, userController.updateUserAiGroup);

// Get users by AI group (admin only)
router.get('/by-group/:group', authenticateUser, adminRequired, userController.getUsersByGroup);

// Change user password
router.put('/change-password', authenticateUser, userController.changePassword);

// Delete user (admin only)
router.delete('/:id', authenticateUser, adminRequired, userController.deleteUser);

// Add user measurements
router.post('/:id/measurements', authenticateUser, userController.addMeasurement);

// Add user progress photos
router.post('/:id/photos', authenticateUser, userController.addProgressPhotos);

// Get user plan content for a specific plan type
router.get('/:id/plan/:planType', authenticateUser, userController.getUserPlanContent);

// Add WebSocket test notification route
router.post('/:userId/test-notification', authenticateUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const authUser = req.user as IUser;

    // Only allow testing for the user themselves or admins
    if (authUser._id.toString() !== userId && authUser.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized' });
      return;
    }

    // Get WebSocket service from app
    const webSocketService = req.app.get('webSocketService') as WebSocketService;

    if (!webSocketService) {
      res.status(500).json({ message: 'WebSocket service not available' });
      return;
    }

    // Test room info
    const roomName = `user_${userId}`;
    const roomInfo = webSocketService.getRoomInfo(roomName);
    console.log(`🧪 Testing notification for user ${userId}, room info:`, roomInfo);

    // Create test notification
    const testNotification = {
      _id: 'test_' + Date.now(),
      userId,
      type: 'plan_update',
      message: 'This is a test notification to verify WebSocket connectivity',
      planType: 'workout',
      read: false,
      createdAt: new Date()
    };

    // Emit test notification
    console.log(`🧪 Emitting test notification to user ${userId}`);
    webSocketService.emitNewNotification(userId, testNotification);

    // Also emit test count update
    const testCounts = { workout: 99, meal: 88, supplement: 77 };
    webSocketService.emitNotificationCountUpdate(userId, testCounts);

    res.json({
      message: 'Test notification sent',
      roomInfo,
      testNotification,
      testCounts
    });
  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router; 