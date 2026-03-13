import express, { Request, Response } from 'express';
import { authenticateUser } from '../middleware/auth.middleware';
import User from '../models/User';

const router = express.Router();

// Batched profile data endpoint
router.get('/:userId', authenticateUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    
    // Get user data
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Return profile data
    const profileData = {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        registrationDate: user.registrationDate,
        fitnessGoals: user.fitnessGoals,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionEndDate: user.subscriptionEndDate,
        subscriptionPrice: user.subscriptionPrice,
        subscriptionCurrency: user.subscriptionCurrency
      },
      measurements: user.measurements || [],
      progressPhotos: user.progressPhotos || [],
      subscriptionStatus: {
        status: user.subscriptionStatus,
        endDate: user.subscriptionEndDate,
        price: user.subscriptionPrice,
        currency: user.subscriptionCurrency
      }
    };

    console.log(`✅ Profile data loaded for user ${userId}`);

    res.json(profileData);
  } catch (error) {
    console.error('Error loading profile data:', error);
    res.status(500).json({ error: 'Failed to load profile data' });
  }
});

export default router; 