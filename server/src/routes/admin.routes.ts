import { Router } from 'express';
import { Request, Response } from 'express';
import User from '../models/User';
import SiteSettings from '../models/SiteSettings';
import Notification from '../models/Notification';
import PlanFeedback from '../models/PlanFeedback';
import { authenticateUser, adminRequired } from '../middleware/auth.middleware';

const router = Router();

// Stripe integration with safe fallbacks
const initializeStripe = () => {
  try {
    if (process.env.STRIPE_SECRET_KEY) {
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      return stripe;
    }
    return null;
  } catch (error) {
    console.log('Stripe not available - running in manual mode');
    return null;
  }
};

// Helper function to sync subscription with Stripe
const syncWithStripe = async (user: any, subscriptionData: any) => {
  const stripe = initializeStripe();
  if (!stripe) {
    console.log('Stripe not configured - subscription saved as manual');
    return { success: true, type: 'manual' };
  }

  try {
    let stripeCustomerId = user.stripeCustomerId;

    // Create Stripe customer if doesn't exist
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: {
          userId: user._id.toString(),
          subscriptionType: 'manual_admin_created'
        }
      });
      stripeCustomerId = customer.id;

      // Update user with Stripe customer ID
      await User.findByIdAndUpdate(user._id, {
        stripeCustomerId: stripeCustomerId
      });
    }

    // Create or update subscription in Stripe
    if (subscriptionData.subscriptionEndDate) {
      const subscriptionEndDate = new Date(subscriptionData.subscriptionEndDate);
      const currentDate = new Date();

      if (subscriptionEndDate > currentDate) {
        // Fetch global price as fallback
        let globalFallbackPrice = 115.00;
        try {
          const globalSettings = await SiteSettings.getSettings();
          globalFallbackPrice = globalSettings.subscriptionPrice;
        } catch (e) {
          console.error('Failed to fetch global price:', e);
        }

        const subscriptionPrice = subscriptionData.subscriptionPrice || user.subscriptionPrice || globalFallbackPrice;
        const currency = subscriptionData.subscriptionCurrency || user.subscriptionCurrency || 'usd';

        // Create a subscription in Stripe
        // Note: This creates a subscription without payment method for admin-managed users
        const subscription = await stripe.subscriptions.create({
          customer: stripeCustomerId,
          items: [{
            price_data: {
              currency: currency,
              product_data: {
                name: 'Fitness Coaching Subscription',
              },
              unit_amount: Math.round(subscriptionPrice * 100), // Convert dollars to cents for Stripe
              recurring: {
                interval: 'month',
              },
            },
          }],
          trial_end: Math.floor(subscriptionEndDate.getTime() / 1000),
          metadata: {
            adminManaged: 'true',
            userId: user._id.toString(),
            customPrice: subscriptionPrice.toString()
          }
        });

        return {
          success: true,
          type: 'stripe',
          subscriptionId: subscription.id,
          stripeCustomerId,
          subscriptionPrice
        };
      }
    }

    return { success: true, type: 'manual', stripeCustomerId };
  } catch (error: any) {
    console.error('Stripe sync error:', error);
    // Fallback to manual if Stripe fails
    return { success: true, type: 'manual', error: error?.message || 'Unknown error' };
  }
};

// Admin dashboard batched data endpoint
router.get('/dashboard', authenticateUser, adminRequired, async (req: Request, res: Response) => {
  try {
    // Get all users
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });

    // Get stats
    const totalUsers = users.length;
    const activeUsers = users.filter(user => user.subscriptionStatus === 'active').length;

    // Get total feedback count
    const totalFeedback = await PlanFeedback.countDocuments();

    // Get unread notifications count
    const unreadNotifications = await Notification.countDocuments({ read: false });

    // Get recent feedback
    const recentFeedback = await PlanFeedback.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    const stats = {
      totalUsers,
      activeUsers,
      totalFeedback,
      unreadNotifications
    };

    const dashboardData = {
      users: users.map(user => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        gender: user.gender,
        emailVerified: user.emailVerified,
        createdAt: user.registrationDate,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionEndDate: user.subscriptionEndDate,
        subscriptionPrice: user.subscriptionPrice,
        subscriptionCurrency: user.subscriptionCurrency,
        registrationDate: user.registrationDate,
        workoutPlan: user.workoutPlan,
        mealPlan: user.mealPlan,
        supplementPlan: user.supplementPlan,
        fitnessGoals: user.fitnessGoals,
        measurements: user.measurements,
        progressPhotos: user.progressPhotos
      })),
      stats,
      recentFeedback
    };

    console.log(`✅ Admin dashboard data loaded:`, {
      userCount: users.length,
      stats
    });

    res.json(dashboardData);
  } catch (error) {
    console.error('Error loading admin dashboard data:', error);
    res.status(500).json({ error: 'Failed to load admin dashboard data' });
  }
});

// Create user manually (admin only)
router.post('/users', authenticateUser, adminRequired, async (req: Request, res: Response) => {
  try {
    const { name, email, password, subscriptionEndDate, subscriptionPrice, subscriptionCurrency } = req.body;

    // Validate input
    if (!name || !email || !password || !subscriptionEndDate) {
      res.status(400).json({ error: 'Name, email, password, and subscription end date are required' });
      return;
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ error: 'User with this email already exists' });
      return;
    }

    // Determine subscription status
    const endDate = new Date(subscriptionEndDate);
    const currentDate = new Date();
    const subscriptionStatus = endDate > currentDate ? 'active' : 'expired';

    // Create user first
    // Get global price as default for new users
    let defaultPrice = 115.00;
    try {
      const globalSettings = await SiteSettings.getSettings();
      defaultPrice = globalSettings.subscriptionPrice;
    } catch (e) {
      console.error('Failed to fetch global price for user creation:', e);
    }

    const newUser = new User({
      name,
      email,
      password, // Let the model hash it
      role: 'user',
      subscriptionEndDate: endDate,
      subscriptionStatus,
      subscriptionType: 'manual', // Will be updated if Stripe sync succeeds
      subscriptionPrice: subscriptionPrice || defaultPrice,
      subscriptionCurrency: subscriptionCurrency || 'usd'
    });

    const savedUser = await newUser.save();

    // Attempt Stripe sync
    const stripeResult = await syncWithStripe(savedUser, {
      subscriptionEndDate,
      subscriptionPrice: savedUser.subscriptionPrice,
      subscriptionCurrency: savedUser.subscriptionCurrency
    });

    // Update user with Stripe data if successful
    if (stripeResult.success && stripeResult.type === 'stripe') {
      await User.findByIdAndUpdate(savedUser._id, {
        subscriptionType: 'stripe',
        stripeCustomerId: stripeResult.stripeCustomerId,
        ...(stripeResult.subscriptionId && { stripeSubscriptionId: stripeResult.subscriptionId })
      });
    }

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        subscriptionEndDate: savedUser.subscriptionEndDate,
        subscriptionStatus: savedUser.subscriptionStatus,
        subscriptionType: stripeResult.type,
        subscriptionPrice: savedUser.subscriptionPrice,
        subscriptionCurrency: savedUser.subscriptionCurrency,
        stripeSync: stripeResult.success
      }
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user subscription (admin only)
router.patch('/users/:userId/subscription', authenticateUser, adminRequired, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { subscriptionEndDate, subscriptionStatus, subscriptionPrice, subscriptionCurrency } = req.body;

    // Validate input
    if (!subscriptionEndDate || !subscriptionStatus) {
      res.status(400).json({ error: 'Subscription end date and status are required' });
      return;
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Update local subscription
    const endDate = new Date(subscriptionEndDate);
    const updateData: any = {
      subscriptionEndDate: endDate,
      subscriptionStatus,
      subscriptionType: user.subscriptionType || 'manual'
    };

    // Update price if provided
    if (subscriptionPrice !== undefined) {
      updateData.subscriptionPrice = subscriptionPrice;
    }
    if (subscriptionCurrency !== undefined) {
      updateData.subscriptionCurrency = subscriptionCurrency;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true });

    if (!updatedUser) {
      res.status(404).json({ error: 'Failed to update user' });
      return;
    }

    // Attempt Stripe sync with updated pricing
    const stripeResult = await syncWithStripe(updatedUser, {
      subscriptionEndDate,
      subscriptionPrice: updatedUser.subscriptionPrice,
      subscriptionCurrency: updatedUser.subscriptionCurrency
    });

    // Update subscription type if Stripe sync was successful
    if (stripeResult.success && stripeResult.type === 'stripe' && user.subscriptionType !== 'stripe') {
      await User.findByIdAndUpdate(userId, {
        subscriptionType: 'stripe',
        stripeCustomerId: stripeResult.stripeCustomerId,
        ...(stripeResult.subscriptionId && { stripeSubscriptionId: stripeResult.subscriptionId })
      });
    }

    res.json({
      message: 'Subscription updated successfully',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        subscriptionEndDate: updatedUser.subscriptionEndDate,
        subscriptionStatus: updatedUser.subscriptionStatus,
        subscriptionType: stripeResult.type,
        subscriptionPrice: updatedUser.subscriptionPrice,
        subscriptionCurrency: updatedUser.subscriptionCurrency,
        stripeSync: stripeResult.success
      }
    });
  } catch (error) {
    console.error('Error updating subscription:', error);
    res.status(500).json({ error: 'Failed to update subscription' });
  }
});

// Update subscription pricing (admin only)
router.patch('/users/:userId/pricing', authenticateUser, adminRequired, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { subscriptionPrice, subscriptionCurrency } = req.body;

    // Validate input
    if (!subscriptionPrice || subscriptionPrice < 1.00) { // Minimum $1.00
      res.status(400).json({ error: 'Subscription price must be at least $1.00' });
      return;
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Update pricing
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        subscriptionPrice,
        subscriptionCurrency: subscriptionCurrency || 'usd'
      },
      { new: true }
    );

    res.json({
      message: 'Subscription pricing updated successfully',
      pricing: {
        subscriptionPrice: updatedUser?.subscriptionPrice,
        subscriptionCurrency: updatedUser?.subscriptionCurrency,
        formattedPrice: `$${((updatedUser?.subscriptionPrice || 0) / 100).toFixed(2)} ${(updatedUser?.subscriptionCurrency || 'USD').toUpperCase()}`
      }
    });
  } catch (error) {
    console.error('Error updating pricing:', error);
    res.status(500).json({ error: 'Failed to update pricing' });
  }
});

// Get Stripe integration status (admin only)
router.get('/stripe-status', authenticateUser, adminRequired, async (req: Request, res: Response) => {
  try {
    const stripe = initializeStripe();
    const isStripeConfigured = !!stripe;

    let stripeInfo = {
      configured: isStripeConfigured,
      mode: 'manual'
    };

    if (isStripeConfigured) {
      try {
        // Test Stripe connection
        await stripe.customers.list({ limit: 1 });
        stripeInfo.mode = process.env.NODE_ENV === 'production' ? 'live' : 'test';
      } catch (error) {
        stripeInfo.configured = false;
      }
    }

    res.json(stripeInfo);
  } catch (error) {
    res.json({ configured: false, mode: 'manual' });
  }
});

export default router; 