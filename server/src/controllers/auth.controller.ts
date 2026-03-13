import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import mongoose from 'mongoose';
import User, { IUser } from '../models/User';
import Stripe from 'stripe';
import { notifyAdminsOfNewUser } from './notification.controller';
import WebSocketService from '../services/websocket.service';
import { sendVerificationEmail } from '../services/email.service';
import SiteSettings from '../models/SiteSettings';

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

// JWT payload interface
interface JwtPayload {
  id: string;
}

/**
 * Register a new user
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  console.log('Register endpoint called with body:', req.body);
  try {
    const { name, email, password, confirmPassword, gender, adminCode, paymentMethodId, planType } = req.body;

    console.log('Admin code received:', adminCode);
    console.log('Environment ADMIN_SECRET:', process.env.ADMIN_SECRET);
    console.log('Payment method ID received:', paymentMethodId);
    console.log('Gender received:', gender);

    // Validate request body
    if (!name || !email || !password || !confirmPassword) {
      console.log('Registration validation failed - missing fields');
      res.status(400).json({ message: 'All fields are required' });
      return;
    }

    if (password !== confirmPassword) {
      console.log('Registration validation failed - passwords do not match');
      res.status(400).json({ message: 'Passwords do not match' });
      return;
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      console.log('Registration failed - user already exists:', email);
      res.status(400).json({ message: 'User already exists with this email' });
      return;
    }

    console.log('Creating new user with email:', email);
    // Create new user - only use environment variable for admin code (no hardcoded fallbacks)
    const isAdmin = adminCode && process.env.ADMIN_SECRET && adminCode === process.env.ADMIN_SECRET;
    console.log('Is admin based on code check:', isAdmin);

    let stripeCustomerId: string | undefined;
    let subscriptionEndDate: Date | undefined;

    // Create Stripe customer for regular users (not admins) and when payment method is provided
    if (!isAdmin && paymentMethodId) {
      // Check if Stripe is properly configured
      if (!stripe) {
        console.error('Stripe not configured - cannot process payment');
        res.status(500).json({ message: 'Payment system not configured. Please contact support.' });
        return;
      }

      try {
        console.log('Looking for existing Stripe customer for email:', email);

        // First, try to find existing customer by email (created during payment)
        const existingCustomers = await stripe.customers.list({
          email: email,
          limit: 1,
        });

        let customer;
        if (existingCustomers.data.length > 0) {
          customer = existingCustomers.data[0];
          console.log('Found existing Stripe customer:', customer.id);
          stripeCustomerId = customer.id;
        } else {
          console.log('No existing customer found, creating new one');
          customer = await stripe.customers.create({
            email,
            name,
            metadata: {
              registration: 'true',
            },
          });
          stripeCustomerId = customer.id;
          console.log('New Stripe customer created:', customer.id);
        }

        // ONE-TIME PAYMENT PROCESSING (No subscription creation)
        try {
          // First, attach the payment method to the customer (handle if already attached)
          try {
            await stripe.paymentMethods.attach(paymentMethodId, {
              customer: customer.id,
            });
            console.log('✅ Payment method attached to customer:', customer.id);
          } catch (attachError: any) {
            // If payment method is already attached, that's fine - continue
            if (attachError.code === 'resource_already_exists') {
              console.log('ℹ️ Payment method already attached to customer:', customer.id);
            } else {
              // Re-throw other errors
              throw attachError;
            }
          }

          // Fetch global subscription price from SiteSettings
          const siteSettings = await SiteSettings.getSettings();

          // Determine charge amount and duration based on planType
          const isPromo = planType === 'promo' && siteSettings.promoEnabled;
          const chargeAmount = isPromo
            ? Math.round(siteSettings.promoPrice * 100)
            : Math.round(siteSettings.subscriptionPrice * 100);
          const subscriptionMonths = isPromo ? siteSettings.promoMonths : 1;
          const paymentDescription = isPromo
            ? `Coach OS ${siteSettings.promoMonths}-Month Promo Package`
            : 'Coach OS Initial Monthly Payment';

          console.log(`Processing ${isPromo ? 'promo' : 'monthly'} payment: $${(chargeAmount / 100).toFixed(2)} for ${subscriptionMonths} month(s)`);

          // Process one-time payment
          const paymentIntent = await stripe.paymentIntents.create({
            amount: chargeAmount,
            currency: 'usd',
            customer: customer.id,
            payment_method: paymentMethodId,
            confirm: true,
            receipt_email: email,
            description: paymentDescription,
            automatic_payment_methods: {
              enabled: true,
              allow_redirects: 'never' // Only allow card payments, no redirects
            },
            metadata: {
              payment_type: 'registration',
              plan_type: isPromo ? 'promo' : 'monthly',
              customer_email: email,
              user_registration: 'true'
            }
          });

          if (paymentIntent.status === 'succeeded') {
            // Payment successful - set subscription end date based on plan
            subscriptionEndDate = new Date();
            subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + subscriptionMonths);

            console.log('✅ Registration payment successful, subscription end date set to:', subscriptionEndDate.toISOString());
          } else if (paymentIntent.status === 'requires_action') {
            // 3D Secure or other action required
            res.status(400).json({
              message: 'Payment requires additional authentication. Please try again.',
              requires_action: true,
              client_secret: paymentIntent.client_secret
            });
            return;
          } else {
            // Payment failed
            res.status(400).json({
              message: 'Payment failed. Please check your payment method and try again.',
              payment_status: paymentIntent.status
            });
            return;
          }

        } catch (paymentError) {
          console.error('Failed to process payment:', paymentError);
          res.status(400).json({
            message: 'Payment processing failed. Please check your payment method and try again.',
            error: paymentError instanceof Error ? paymentError.message : 'Unknown payment error'
          });
          return;
        }

      } catch (stripeError) {
        console.error('Failed to process Stripe customer:', stripeError);
        res.status(400).json({
          message: 'Payment processing failed. Please check your payment details and try again.',
          error: stripeError instanceof Error ? stripeError.message : 'Unknown payment error'
        });
        return;
      }
    }

    // Generate verification token for non-admin users
    const verificationToken = isAdmin ? undefined : crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = isAdmin ? undefined : new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Fetch global subscription price for setting per-user price
    const globalSettings = await SiteSettings.getSettings();

    const newUser = new User({
      name,
      email,
      password,
      gender,
      stripeCustomerId,
      // Set role to admin if admin code is provided and correct
      role: isAdmin ? 'admin' : 'user',
      // Admins are auto-verified, regular users need email verification
      emailVerified: isAdmin ? true : false,
      verificationToken,
      verificationTokenExpires,
      // Set subscription fields for paying users (simplified - no subscription IDs)
      ...(subscriptionEndDate && {
        subscriptionEndDate,
        subscriptionStatus: 'active',
        subscriptionType: 'stripe',
        subscriptionPrice: globalSettings.subscriptionPrice,
        subscriptionCurrency: 'usd'
      })
    });


    console.log('User role being set to:', newUser.role);

    const savedUser = await newUser.save();
    console.log('User saved successfully with ID:', savedUser._id);
    const user = savedUser as IUser;

    // For admin users, auto-login as before
    if (isAdmin) {
      const token = generateToken(user._id.toString());
      console.log('JWT token generated successfully for admin');

      res.status(201).json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          gender: user.gender,
          role: user.role,
          stripeCustomerId: user.stripeCustomerId,
          subscriptionStatus: user.subscriptionStatus,
          subscriptionEndDate: user.subscriptionEndDate,
          subscriptionType: user.subscriptionType,
        }
      });
      console.log('Admin registration successful for:', email);
      return;
    }

    // For regular users, send verification email
    try {
      await sendVerificationEmail(email, name, verificationToken!);
      console.log('Verification email sent to:', email);
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // Don't block registration if email fails — user can resend later
    }

    // Return success without JWT — user must verify email first
    res.status(201).json({
      requiresVerification: true,
      message: 'Registration successful! Please check your email to verify your account.',
      email: user.email,
    });
    console.log('Registration successful (pending verification) for:', email);

    // Notify admins of new user with WebSocket for real-time notifications
    const webSocketService = req.app.get('webSocketService') as WebSocketService;
    await notifyAdminsOfNewUser(user, webSocketService);
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      message: 'Server error during registration',
      error: error instanceof Error ? error.message : 'Unknown server error'
    });
  }
};

/**
 * Login a user
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  console.log('Login endpoint called with body:', req.body);
  try {
    const { email, password } = req.body;

    // Validate request body
    if (!email || !password) {
      console.log('Login validation failed - missing email or password');
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    // Find user by email
    const foundUser = await User.findOne({ email });

    if (!foundUser) {
      console.log('Login failed - user not found:', email);
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    const user = foundUser as IUser;
    console.log('User found with email:', email);

    // Check if email is verified
    // Only block users who were created after verification was added (have a verificationToken)
    // Existing users without a token are granddfathered in
    if (user.emailVerified === false && user.verificationToken) {
      console.log('Login failed - email not verified for:', email);
      res.status(403).json({
        message: 'Please verify your email before logging in. Check your inbox for the verification link.',
        requiresVerification: true,
        email: user.email
      });
      return;
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      console.log('Login failed - password does not match for:', email);
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    // Generate JWT
    const token = generateToken(user._id.toString());
    console.log('JWT token generated successfully for:', email);

    // Return user info and token
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        gender: user.gender,
        role: user.role,
        workoutPlan: user.workoutPlan,
        mealPlan: user.mealPlan,
        supplementPlan: user.supplementPlan,
        measurements: user.measurements,
        progressPhotos: user.progressPhotos,
        fitnessGoals: user.fitnessGoals
      }
    });
    console.log('Login successful for:', email);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Verify email with token
 */
export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.params;

    if (!token) {
      res.status(400).json({ message: 'Verification token is required' });
      return;
    }

    const user = await User.findOne({
      verificationToken: token,
      verificationTokenExpires: { $gt: new Date() },
    });

    if (!user) {
      res.status(400).json({
        message: 'Invalid or expired verification link. Please request a new one.',
        expired: true
      });
      return;
    }

    // Mark email as verified and clear token
    user.emailVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    console.log('✅ Email verified for:', user.email);
    res.json({
      message: 'Email verified successfully! You can now log in.',
      verified: true
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ message: 'Server error during verification' });
  }
};

/**
 * Resend verification email
 */
export const resendVerification = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }

    const user = await User.findOne({ email }) as IUser | null;

    if (!user) {
      // Don't reveal if user exists or not
      res.json({ message: 'If an account exists with this email, a verification link has been sent.' });
      return;
    }

    if (user.emailVerified) {
      res.status(400).json({ message: 'Email is already verified. You can log in.' });
      return;
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.verificationToken = verificationToken;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    // Send new verification email
    await sendVerificationEmail(email, user.name, verificationToken);

    console.log('✅ Verification email resent to:', email);
    res.json({ message: 'Verification email sent. Please check your inbox.' });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ message: 'Failed to resend verification email. Please try again.' });
  }
};

/**
 * Get current user information
 */
export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  console.log('Get current user endpoint called');
  try {
    const user = req.user as IUser;
    console.log('Current user fetched:', user.email);

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      gender: user.gender,
      role: user.role,
      workoutPlan: user.workoutPlan,
      mealPlan: user.mealPlan,
      supplementPlan: user.supplementPlan,
      measurements: user.measurements,
      progressPhotos: user.progressPhotos,
      fitnessGoals: user.fitnessGoals
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Generate JWT token
 */
const generateToken = (userId: string): string => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  const payload: JwtPayload = { id: userId };

  return jwt.sign(
    payload,
    jwtSecret,
    { expiresIn: '7d' }
  );
}; 