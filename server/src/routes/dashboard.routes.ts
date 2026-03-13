import express, { Request, Response } from 'express';
import { authenticateUser } from '../middleware/auth.middleware';
import User from '../models/User';
import Notification from '../models/Notification';

const router = express.Router();

// Batched dashboard data endpoint
router.get('/:userId', authenticateUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    
    // Get user data
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Get notification counts by plan type
    const notificationCounts = await Notification.aggregate([
      {
        $match: {
          userId: userId,
          read: false
        }
      },
      {
        $group: {
          _id: '$planType',
          count: { $sum: 1 }
        }
      }
    ]);

    // Convert aggregation result to object
    const notifications = {
      workout: 0,
      meal: 0,
      supplement: 0
    };

    notificationCounts.forEach(item => {
      if (item._id && ['workout', 'meal', 'supplement'].includes(item._id)) {
        notifications[item._id as keyof typeof notifications] = item.count;
      }
    });

    // Get plan data
    const plans = {
      workout: user.workoutPlan || '',
      meal: user.mealPlan || '',
      supplement: user.supplementPlan || ''
    };

    // Return batched data
    const dashboardData = {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        workoutPlan: user.workoutPlan,
        mealPlan: user.mealPlan,
        supplementPlan: user.supplementPlan,
        fitnessGoals: user.fitnessGoals,
        measurements: user.measurements,
        progressPhotos: user.progressPhotos,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionEndDate: user.subscriptionEndDate,
        subscriptionPrice: user.subscriptionPrice,
        subscriptionCurrency: user.subscriptionCurrency
      },
      notifications,
      plans
    };

    console.log(`✅ Dashboard data loaded for user ${userId}:`, {
      notificationCounts: notifications,
      plansLoaded: Object.keys(plans).filter(key => plans[key as keyof typeof plans])
    });

    res.json(dashboardData);
  } catch (error) {
    console.error('Error loading dashboard data:', error);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

export default router; 