import { Router } from 'express';
import { Request, Response } from 'express';
import User from '../models/User';
import SiteSettings from '../models/SiteSettings';
import { authenticateUser } from '../middleware/auth.middleware';

const router = Router();

// Safe Stripe initialization (only for customer management, not subscriptions)
const initializeStripe = () => {
  try {
    if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== 'sk_test_...') {
      const Stripe = require('stripe');
      return new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: '2025-04-30.basil',
      });
    }
    return null;
  } catch (error) {
    console.log('Stripe not available - running in manual mode');
    return null;
  }
};

const stripe = initializeStripe();

// Simplified payment details interface (database-only)
interface PaymentDetails {
  userId: string;
  stripeCustomerId: string;
  subscriptionEndDate: string;
  subscriptionStatus: 'active' | 'expired' | 'cancelled' | 'trial';
  amount: number;
  daysRemaining: number;
  subscriptionType: 'stripe' | 'manual';
  isActive: boolean;
}

// Helper function to calculate subscription status based on end date
async function calculateSubscriptionStatus(user: any): Promise<PaymentDetails> {
  const now = new Date();
  const endDate = user.subscriptionEndDate ? new Date(user.subscriptionEndDate) : null;

  let daysRemaining = 0;
  let isActive = false;
  let status = user.subscriptionStatus || 'trial';

  // Fetch global price as fallback
  let globalPrice = 115.00;
  try {
    const settings = await SiteSettings.getSettings();
    globalPrice = settings.subscriptionPrice;
  } catch (e) {
    console.error('Failed to fetch site settings for price fallback:', e);
  }

  if (endDate) {
    const timeDiff = endDate.getTime() - now.getTime();
    daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));

    // Auto-update expired subscriptions
    if (daysRemaining <= 0 && status === 'active') {
      status = 'expired';
      // Update in database
      User.findByIdAndUpdate(user._id, { subscriptionStatus: 'expired' }).catch(console.error);
    }

    // Active if not expired and status is active or cancelled (but still within period)
    isActive = daysRemaining > 0 && (status === 'active' || status === 'cancelled');
  }

  return {
    userId: user._id.toString(),
    stripeCustomerId: user.stripeCustomerId || 'no_customer',
    subscriptionEndDate: endDate ? endDate.toISOString().split('T')[0] : 'not_set',
    subscriptionStatus: status,
    amount: user.subscriptionPrice || globalPrice,
    daysRemaining: Math.max(0, daysRemaining),
    subscriptionType: user.subscriptionType || 'manual',
    isActive
  };
}

// Get current user's payment details (simplified - database only)
router.get('/me', authenticateUser, async (req: Request, res: Response) => {
  try {
    const user = req.user as any;

    // Admin users don't have subscription details
    if (user.role === 'admin') {
      res.json({
        userId: user._id.toString(),
        subscriptionStatus: 'admin',
        message: 'Admin users do not have subscription details',
        isActive: true,
        daysRemaining: 999
      });
      return;
    }

    // Calculate subscription status from database only
    const paymentDetails = await calculateSubscriptionStatus(user);

    console.log('📊 Payment details for user:', user.email, paymentDetails);
    res.json(paymentDetails);
  } catch (error) {
    console.error('Error fetching payment details:', error);
    res.status(500).json({ error: 'Failed to fetch payment details' });
  }
});

// Get current user's payment details (alternative endpoint)
router.get('/current', authenticateUser, async (req: Request, res: Response) => {
  try {
    const user = req.user as any;

    // Admin users don't have subscription details
    if (user.role === 'admin') {
      res.json({
        userId: user._id.toString(),
        subscriptionStatus: 'admin',
        message: 'Admin users do not have subscription details',
        isActive: true,
        daysRemaining: 999
      });
      return;
    }

    // Calculate subscription status from database only
    const paymentDetails = await calculateSubscriptionStatus(user);

    console.log('📊 Current payment details for user:', user.email, paymentDetails);
    res.json(paymentDetails);
  } catch (error) {
    console.error('Error fetching current payment details:', error);
    res.status(500).json({ error: 'Failed to fetch payment details' });
  }
});

// Get specific user's payment details (admin only)
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    // Get user from database
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Admin users don't have subscription details
    if (user.role === 'admin') {
      res.json({
        userId: user._id.toString(),
        subscriptionStatus: 'admin',
        message: 'Admin users do not have subscription details',
        isActive: true,
        daysRemaining: 999
      });
      return;
    }

    // Calculate subscription status from database only
    const paymentDetails = await calculateSubscriptionStatus(user);

    console.log('📊 Admin viewing payment details for user:', user.email, paymentDetails);
    res.json(paymentDetails);
  } catch (error) {
    console.error('Error fetching user payment details:', error);
    res.status(500).json({ error: 'Failed to fetch payment details' });
  }
});

// NEW: Renewal subscription endpoint
router.post('/renew-subscription', authenticateUser, async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    const { paymentMethodId } = req.body;

    if (user.role === 'admin') {
      res.status(400).json({ error: 'Admin users cannot renew subscriptions' });
      return;
    }

    if (!stripe) {
      res.status(500).json({ error: 'Payment system not configured' });
      return;
    }

    // Check if user has Stripe customer ID
    if (!user.stripeCustomerId) {
      res.status(400).json({ error: 'User does not have Stripe customer setup. Please contact support.' });
      return;
    }

    // Fetch global price as fallback
    let globalPrice = 115.00;
    try {
      const settings = await SiteSettings.getSettings();
      globalPrice = settings.subscriptionPrice;
    } catch (e) {
      console.error('Failed to fetch site settings for renewal price:', e);
    }

    const amount = (user.subscriptionPrice || globalPrice) * 100; // Convert to cents

    try {
      // Create payment intent for renewal using existing customer
      const paymentIntentData: any = {
        amount,
        currency: user.subscriptionCurrency || 'usd',
        customer: user.stripeCustomerId, // Reuse existing customer
        receipt_email: user.email,
        description: 'Coach OS Monthly Renewal',
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never' // Only allow card payments, no redirects
        },
        metadata: {
          payment_type: 'renewal',
          user_id: user._id.toString(),
          customer_email: user.email
        }
      };

      // If payment method provided, process immediately
      if (paymentMethodId) {
        // First attach payment method to customer (handle if already attached)
        try {
          await stripe.paymentMethods.attach(paymentMethodId, {
            customer: user.stripeCustomerId,
          });
          console.log('✅ Payment method attached for renewal:', user.stripeCustomerId);
        } catch (attachError: any) {
          // If payment method is already attached, that's fine - continue
          if (attachError.code === 'resource_already_exists') {
            console.log('ℹ️ Payment method already attached for renewal:', user.stripeCustomerId);
          } else {
            // Re-throw other errors
            throw attachError;
          }
        }

        paymentIntentData.payment_method = paymentMethodId;
        paymentIntentData.confirm = true;
      }

      const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

      if (paymentIntent.status === 'requires_action') {
        res.json({
          requires_action: true,
          client_secret: paymentIntent.client_secret,
        });
      } else if (paymentIntent.status === 'succeeded') {
        // Payment successful - extend subscription immediately
        const currentEndDate = user.subscriptionEndDate ? new Date(user.subscriptionEndDate) : new Date();
        const now = new Date();

        // If subscription is still active, extend from current end date, otherwise from now
        const startDate = currentEndDate > now ? currentEndDate : now;

        // Add one month properly handling month boundaries
        const newEndDate = new Date(startDate);
        const originalDay = newEndDate.getDate();
        newEndDate.setMonth(newEndDate.getMonth() + 1);

        // If the day changed due to shorter month, set to last day of target month
        if (newEndDate.getDate() !== originalDay) {
          newEndDate.setDate(0); // Sets to last day of previous month (which is our target month)
        }

        await User.findByIdAndUpdate(user._id, {
          subscriptionEndDate: newEndDate,
          subscriptionStatus: 'active',
          // Clear cancellation flags
          cancelAtPeriodEnd: false,
          cancelledAt: null,
        });

        console.log('✅ Subscription renewed for user:', user.email, 'until:', newEndDate.toISOString());

        res.json({
          success: true,
          payment_intent_id: paymentIntent.id,
          subscription_extended_until: newEndDate.toISOString(),
          message: 'Subscription renewed successfully'
        });
      } else {
        // Payment pending or requires additional action
        res.json({
          client_secret: paymentIntent.client_secret,
          payment_intent_id: paymentIntent.id,
        });
      }
    } catch (stripeError) {
      console.error('Stripe payment error:', stripeError);
      res.status(400).json({
        error: stripeError instanceof Error ? stripeError.message : 'Payment processing failed',
      });
    }
  } catch (error) {
    console.error('Renewal payment error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Renewal payment failed',
    });
  }
});

export default router; 