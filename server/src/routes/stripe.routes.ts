import express from 'express';
import Stripe from 'stripe';
import User from '../models/User';
import SiteSettings from '../models/SiteSettings';

const router = express.Router();
const webhookRouter = express.Router();

// Initialize Stripe with proper error handling - no fallback keys
const initializeStripe = () => {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeSecretKey || stripeSecretKey === 'sk_test_...') {
    console.error('STRIPE_SECRET_KEY environment variable is not properly configured');
    return null;
  }

  return new Stripe(stripeSecretKey, {
    apiVersion: '2025-04-30.basil',
  });
};

const stripe = initializeStripe();

// Process payment for registration (one-time payment)
router.post('/process-payment', async (req, res) => {
  if (!stripe) {
    res.status(500).json({ error: 'Payment system not configured' });
    return;
  }

  try {
    const { amount, currency, customer_email, card } = req.body;

    // Create a payment method
    const paymentMethod = await stripe.paymentMethods.create({
      type: 'card',
      card: {
        number: card.number,
        exp_month: card.exp_month,
        exp_year: card.exp_year,
        cvc: card.cvc,
      },
      billing_details: {
        name: card.name,
        email: customer_email,
      },
    });

    // Create a payment intent (one-time payment, no subscription)
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      payment_method: paymentMethod.id,
      confirmation_method: 'manual',
      confirm: true,
      receipt_email: customer_email,
      description: 'Coach OS Monthly Payment',
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never' // Only allow card payments, no redirects
      },
      return_url: `${process.env.FRONTEND_URL}/register`,
      metadata: {
        payment_type: 'monthly_subscription',
        customer_email: customer_email
      }
    });

    if (paymentIntent.status === 'requires_action') {
      // 3D Secure authentication required
      res.json({
        requires_action: true,
        client_secret: paymentIntent.client_secret,
        payment_method_id: paymentMethod.id,
      });
    } else if (paymentIntent.status === 'succeeded') {
      // Payment successful
      res.json({
        success: true,
        payment_method_id: paymentMethod.id,
        payment_intent_id: paymentIntent.id,
      });
    } else {
      res.status(400).json({
        error: 'Payment failed',
      });
    }
  } catch (error) {
    console.error('Stripe payment error:', error);
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Payment processing failed',
    });
  }
});

// Create payment intent for renewals (one-time payment)
router.post('/create-payment-intent', async (req, res) => {
  if (!stripe) {
    res.status(500).json({ error: 'Payment system not configured' });
    return;
  }

  try {
    const { amount, currency, customer, customer_email, description = 'Coach OS Monthly Payment' } = req.body;

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      customer, // Use existing customer ID for renewals
      receipt_email: customer_email,
      description,
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never' // Only allow card payments, no redirects
      },
      metadata: {
        payment_type: 'renewal',
        customer_email: customer_email
      }
    });

    res.json({
      client_secret: paymentIntent.client_secret,
      payment_intent_id: paymentIntent.id,
    });
  } catch (error) {
    console.error('Stripe payment intent error:', error);
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Payment intent creation failed',
    });
  }
});

// NEW: Renewal payment endpoint
router.post('/renew-subscription', async (req, res) => {
  if (!stripe) {
    res.status(500).json({ error: 'Payment system not configured' });
    return;
  }

  try {
    const { userId, paymentMethodId } = req.body;

    if (!userId) {
      res.status(400).json({ error: 'User ID is required' });
      return;
    }

    // Find user in database
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Check if user has Stripe customer ID
    if (!user.stripeCustomerId) {
      res.status(400).json({ error: 'User does not have Stripe customer setup' });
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

    // Create payment intent for renewal
    const paymentIntentData: any = {
      amount,
      currency: user.subscriptionCurrency || 'usd',
      customer: user.stripeCustomerId,
      receipt_email: user.email,
      description: 'Coach OS Monthly Renewal',
      metadata: {
        payment_type: 'renewal',
        user_id: userId,
        customer_email: user.email
      }
    };

    // If payment method provided, include it
    if (paymentMethodId) {
      paymentIntentData.payment_method = paymentMethodId;
      paymentIntentData.confirmation_method = 'manual';
      paymentIntentData.confirm = true;
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    if (paymentIntent.status === 'requires_action') {
      res.json({
        requires_action: true,
        client_secret: paymentIntent.client_secret,
      });
    } else if (paymentIntent.status === 'succeeded') {
      // Payment successful - extend subscription (also handled by webhook)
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

      await User.findByIdAndUpdate(userId, {
        subscriptionEndDate: newEndDate,
        subscriptionStatus: 'active',
        // Clear cancellation flags
        cancelAtPeriodEnd: false,
        cancelledAt: null,
      });

      res.json({
        success: true,
        payment_intent_id: paymentIntent.id,
        subscription_extended_until: newEndDate.toISOString(),
      });
    } else {
      res.json({
        client_secret: paymentIntent.client_secret,
        payment_intent_id: paymentIntent.id,
      });
    }
  } catch (error) {
    console.error('Renewal payment error:', error);
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Renewal payment failed',
    });
  }
});

// Webhook endpoint for Stripe events (separate router for raw body)
webhookRouter.post('/', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe) {
    res.status(500).json({ error: 'Payment system not configured' });
    return;
  }

  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig as string, endpointSecret as string);
  } catch (err) {
    console.log(`Webhook signature verification failed.`, err);
    res.status(400).send(`Webhook Error: ${err}`);
    return;
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      console.log('✅ PaymentIntent succeeded:', paymentIntent.id);

      try {
        // Extract customer information
        const customerId = paymentIntent.customer as string;
        const amount = paymentIntent.amount;
        const paymentType = paymentIntent.metadata?.payment_type;

        if (customerId && paymentType) {
          // Skip processing registration payments - they are handled in the registration endpoint
          if (paymentType === 'registration') {
            console.log(`ℹ️ Skipping webhook processing for registration payment (already handled in registration endpoint)`);
            break;
          }

          // Skip processing renewal payments - they are handled in the /renew-subscription endpoint
          if (paymentType === 'renewal') {
            console.log(`ℹ️ Skipping webhook processing for renewal payment (already handled in renewal endpoint)`);
            break;
          }

          // Find user by Stripe customer ID
          const user = await User.findOne({ stripeCustomerId: customerId });

          if (user) {
            console.log(`🔄 Processing ${paymentType} payment for user:`, user.email);

            // Calculate new subscription end date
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

            // Update user subscription
            await User.findByIdAndUpdate(user._id, {
              subscriptionEndDate: newEndDate,
              subscriptionStatus: 'active',
              // Clear cancellation flags if this is a renewal
              cancelAtPeriodEnd: false,
              cancelledAt: null,
            });

            console.log(`✅ Extended subscription for ${user.email} until:`, newEndDate.toISOString());

            // TODO: Send confirmation email or notification
          } else {
            console.warn('⚠️ No user found for Stripe customer:', customerId);
          }
        }
      } catch (error) {
        console.error('❌ Error processing payment_intent.succeeded:', error);
      }
      break;

    case 'payment_intent.payment_failed':
      const failedPayment = event.data.object as Stripe.PaymentIntent;
      console.log('❌ PaymentIntent failed:', failedPayment.id);

      // TODO: Handle failed payments (notify user, log, etc.)
      break;

    case 'payment_method.attached':
      const paymentMethod = event.data.object;
      console.log('💳 PaymentMethod attached to customer:', paymentMethod.id);
      break;

    default:
      console.log(`🔍 Unhandled event type: ${event.type}`);
  }

  res.json({ received: true });
});

export default router;
export { webhookRouter }; 