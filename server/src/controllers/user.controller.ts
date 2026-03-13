import { Request, Response } from 'express';
import User, { IUser, IMeasurement, IProgressPhoto } from '../models/User';
import { Types } from 'mongoose';
import mongoose from 'mongoose';
import Message from '../models/Message';
import PlanFeedback from '../models/PlanFeedback';
import { createNotification } from './notification.controller';
import WebSocketService from '../services/websocket.service';
import ProgressFeedback from '../models/ProgressFeedback';
import { uploadFeedbackToCloudinary } from '../config/cloudinary';

/**
 * Get all users (admin only)
 */
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user is admin
    if (authUser.role !== 'admin') {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // 🚀 OPTIMIZED: Only fetch needed fields for admin dashboard
    const users = await User.find({})
      .select('name email gender role aiGroup subscriptionStatus subscriptionType subscriptionEndDate registrationDate measurements progressPhotos fitnessGoals workoutPlan mealPlan supplementPlan')
      .lean() // Faster queries, returns plain objects
      .sort({ registrationDate: -1 }); // Latest users first

    console.log(`📊 User query: Retrieved ${users.length} users with optimized projection`);
    res.json(users);
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get user by ID
 */
export const getUserById = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is admin or the requested user
    const currentUser = req.user as IUser;
    if (currentUser.role !== 'admin' && currentUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Not authorized to access this user data' });
      return;
    }

    const user = await User.findById(userId).select('-password');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Promote a user to admin
 */
export const promoteToAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user is admin
    if (authUser.role !== 'admin') {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    const { userId } = req.params;

    // Validate user id
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Find user to promote
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Already an admin
    if (user.role === 'admin') {
      res.status(400).json({ message: 'User is already an admin' });
      return;
    }

    // Promote user to admin
    user.role = 'admin';
    await user.save();

    res.json({ message: 'User promoted to admin successfully', userId, role: 'admin' });
  } catch (error) {
    console.error('Promote to admin error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Update user plan (workout, meal, or supplement)
 */
export const updateUserPlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const { planType, planContent } = req.body;

    console.log('🔄 Update plan request received:', { userId, planType, planContentLength: planContent?.length });

    // Validate request
    if (!planType || !planContent) {
      console.log('❌ Validation failed: missing planType or planContent');
      res.status(400).json({ message: 'Plan type and content are required' });
      return;
    }

    if (!['workout', 'meal', 'supplement'].includes(planType)) {
      console.log('❌ Validation failed: invalid planType:', planType);
      res.status(400).json({ message: 'Invalid plan type' });
      return;
    }

    console.log('✅ Request validation passed');

    // Get authenticated user
    const currentUser = req.user as IUser;
    console.log('👤 Authenticated user:', { id: currentUser._id, role: currentUser.role, name: currentUser.name });

    // Check if user has permission (admin or self)
    if (currentUser.role !== 'admin' && currentUser._id.toString() !== userId) {
      console.log('❌ Permission denied: user not admin and not updating own plan');
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    console.log('✅ Permission check passed');

    // Find user to update
    console.log('🔍 Looking for user with ID:', userId);

    try {
      const user = await User.findById(userId);

      if (!user) {
        console.log('❌ User not found with ID:', userId);
        res.status(404).json({ message: 'User not found' });
        return;
      }

      console.log('✅ User found:', { id: user._id, name: user.name, email: user.email });

      // Get the old plan content to check if it has changed
      const oldPlanContent = planType === 'workout'
        ? user.workoutPlan
        : planType === 'meal'
          ? user.mealPlan
          : user.supplementPlan;

      console.log('📝 Old plan content length:', oldPlanContent?.length || 0);
      console.log('📝 New plan content length:', planContent?.length || 0);

      // Update plan based on type
      console.log('🔄 Updating plan field...');
      if (planType === 'workout') {
        user.workoutPlan = planContent;
      } else if (planType === 'meal') {
        user.mealPlan = planContent;
      } else if (planType === 'supplement') {
        user.supplementPlan = planContent;
      }

      console.log(`✅ Plan field updated locally for ${planType}`);

      // Save user to database
      console.log('💾 Saving user to database...');
      await user.save();
      console.log('✅ User saved successfully');

      // Create a notification if an admin updated the plan and the content actually changed
      if (currentUser.role === 'admin' && oldPlanContent !== planContent) {
        const planTypeLabel = planType.charAt(0).toUpperCase() + planType.slice(1);

        console.log(`🔔 Admin updated plan - creating notification for user ${userId}`);

        try {
          // Get WebSocket service from app
          const webSocketService = req.app.get('webSocketService') as WebSocketService;

          if (!webSocketService) {
            console.error('❌ WebSocket service not available in user controller');
          } else {
            console.log('✅ WebSocket service available');
          }

          console.log(`🔔 Creating plan_update notification for user ${userId}`);

          const notification = await createNotification(
            userId,
            'plan_update',
            `Your ${planTypeLabel} Plan has been updated by your coach.`,
            planType,
            webSocketService
          );

          if (notification) {
            console.log(`✅ Notification created successfully: ${notification._id}`);
          } else {
            console.error(`❌ Failed to create notification for user ${userId}`);
          }
        } catch (notificationError) {
          console.error('❌ Error creating notification:', notificationError);
          // Don't fail the whole request if notification fails
        }
      } else {
        if (currentUser.role !== 'admin') {
          console.log(`ℹ️ Non-admin user updating plan - no notification needed`);
        } else if (oldPlanContent === planContent) {
          console.log(`ℹ️ Plan content unchanged - no notification needed`);
        }
      }

      console.log('✅ Plan update completed successfully');
      res.json({ message: `${planType} plan updated successfully` });

    } catch (dbError: any) {
      console.error('❌ Database error during plan update:', dbError);
      console.error('❌ Database error details:', {
        name: dbError.name,
        message: dbError.message,
        stack: dbError.stack
      });
      res.status(500).json({ message: 'Database error occurred while updating plan' });
      return;
    }

  } catch (error: any) {
    console.error('❌ Unexpected error in updateUserPlan:', error);
    console.error('❌ Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      userId: req.params.id,
      body: req.body
    });
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Add user measurement
 */
export const addMeasurement = async (req: Request, res: Response): Promise<void> => {
  try {
    const { weight, chest, biceps, waist } = req.body;
    const userId = req.params.id;

    // Validate request body (waist is now optional for backward compatibility)
    if (!weight || !chest || !biceps) {
      res.status(400).json({ message: 'Weight, chest, and biceps fields are required' });
      return;
    }

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is admin or the requested user
    const currentUser = req.user as IUser;
    if (currentUser.role !== 'admin' && currentUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Not authorized to update this user' });
      return;
    }

    // Create measurement object (waist defaults to 0 if not provided)
    const measurement: IMeasurement = {
      date: new Date(),
      weight: Number(weight),
      chest: Number(chest),
      biceps: Number(biceps),
      waist: waist ? Number(waist) : 0,
    };

    // Add measurement to user
    const user = await User.findByIdAndUpdate(
      userId,
      { $push: { measurements: measurement } },
      { new: true }
    ).select('-password');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // 🔔 Send real-time notifications to admins if a user added measurements
    if (currentUser.role === 'user') {
      console.log(`📏 User ${user.name} added new measurements`);

      // Find admin users to notify
      const admins = await User.find({ role: 'admin' });

      if (admins.length > 0) {
        // Get WebSocket service from app
        const webSocketService = req.app.get('webSocketService') as WebSocketService;

        for (const admin of admins) {
          const waistText = waist ? `, Waist: ${waist}cm` : '';
          await createNotification(
            admin._id.toString(),
            'profile_update',
            `${user.name} has updated their body measurements (Weight: ${weight}kg, Chest: ${chest}cm, Biceps: ${biceps}cm${waistText}).`,
            'measurements',
            webSocketService,
            user._id.toString() // Pass the source user ID
          );
        }

        console.log(`✅ Sent measurement notifications to ${admins.length} admins`);
      }
    }

    res.json(user);
  } catch (error) {
    console.error('Add measurement error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Add progress photos
 */
export const addProgressPhotos = async (req: Request, res: Response): Promise<void> => {
  try {
    const { frontView, sideView, backView } = req.body;
    const userId = req.params.id;

    // Validate request body
    if (!frontView || !sideView || !backView) {
      res.status(400).json({ message: 'All photo views are required' });
      return;
    }

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is admin or the requested user
    const currentUser = req.user as IUser;
    if (currentUser.role !== 'admin' && currentUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Not authorized to update this user' });
      return;
    }

    // Create progress photos object
    const photos: IProgressPhoto = {
      date: new Date(),
      frontView,
      sideView,
      backView,
    };

    // Add photos to user
    const user = await User.findByIdAndUpdate(
      userId,
      { $push: { progressPhotos: photos } },
      { new: true }
    ).select('-password');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // 🔔 Send real-time notifications to admins if a user added progress photos
    if (currentUser.role === 'user') {
      console.log(`📸 User ${user.name} added new progress photos`);

      // Find admin users to notify
      const admins = await User.find({ role: 'admin' });

      if (admins.length > 0) {
        // Get WebSocket service from app
        const webSocketService = req.app.get('webSocketService') as WebSocketService;

        for (const admin of admins) {
          await createNotification(
            admin._id.toString(),
            'profile_update',
            `${user.name} has uploaded new progress photos showing their fitness journey.`,
            'photos',
            webSocketService,
            user._id.toString() // Pass the source user ID
          );
        }

        console.log(`✅ Sent progress photo notifications to ${admins.length} admins`);
      }
    }

    res.json(user);
  } catch (error) {
    console.error('Add progress photos error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Add user measurements
 */
export const addUserMeasurements = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const measurements = req.body;

    // Validate measurements (waist is now optional)
    if (!measurements.date || !measurements.weight || !measurements.chest || !measurements.biceps) {
      res.status(400).json({ message: 'Date, weight, chest, and biceps fields are required' });
      return;
    }

    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user has permission (admin or self)
    if (authUser.role !== 'admin' && authUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Find user to update
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Add measurements (ensure waist has a default value)
    user.measurements = user.measurements || [];
    const measurementWithDefaults = {
      ...measurements,
      waist: measurements.waist || 0
    };
    user.measurements.push(measurementWithDefaults);

    await user.save();

    res.json({ message: 'Measurements added successfully' });
  } catch (error) {
    console.error('Add user measurements error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Add user progress photos
 */
export const addUserProgressPhotos = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const photos = req.body;

    // Validate photos
    if (!photos.date || !photos.frontView || !photos.sideView || !photos.backView) {
      res.status(400).json({ message: 'All photo fields are required' });
      return;
    }

    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user has permission (admin or self)
    if (authUser.role !== 'admin' && authUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Find user to update
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Add photos
    user.progressPhotos = user.progressPhotos || [];
    user.progressPhotos.push(photos);

    await user.save();

    res.json({ message: 'Progress photos added successfully' });
  } catch (error) {
    console.error('Add user progress photos error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Delete a user (admin only)
 */
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user is admin
    if (authUser.role !== 'admin') {
      res.status(403).json({ message: 'Access denied: Admin privileges required' });
      return;
    }

    // Prevent admin from deleting themselves
    if (authUser._id.toString() === userId) {
      res.status(400).json({ message: 'You cannot delete your own admin account' });
      return;
    }

    // Find and delete user
    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json({ message: 'User deleted successfully', userId });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get all admin users
 */
export const getAdminUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    // Get all users with admin role
    const adminUsers = await User.find({ role: 'admin' }, '-password');
    res.json(adminUsers);
  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Handle user feedback for a plan
 */
export const handlePlanFeedback = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const { planType, feedback } = req.body;

    console.log('User plan feedback:', { userId, planType, feedback });

    // Validate request
    if (!planType || !feedback) {
      res.status(400).json({ message: 'Plan type and feedback are required' });
      return;
    }

    if (!['workout', 'meal', 'supplement'].includes(planType)) {
      res.status(400).json({ message: 'Invalid plan type' });
      return;
    }

    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user has permission (must be self)
    if (authUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Find user who sent feedback
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Process file attachment if present (from multer memory storage)
    const attachments: { url: string; fileName: string; fileType: string }[] = [];
    const uploadedFile = req.file as Express.Multer.File | undefined;
    if (uploadedFile) {
      try {
        // Upload to Cloudinary with correct resource_type (image vs raw)
        const cloudResult = await uploadFeedbackToCloudinary(uploadedFile);
        attachments.push({
          url: cloudResult.secure_url,
          fileName: uploadedFile.originalname,
          fileType: uploadedFile.mimetype
        });
        console.log('File attachment uploaded:', { fileName: uploadedFile.originalname, url: cloudResult.secure_url });
      } catch (uploadErr) {
        console.error('Failed to upload attachment to Cloudinary:', uploadErr);
        res.status(500).json({ message: 'Failed to upload attachment' });
        return;
      }
    }

    // Check if feedback for this plan type already exists
    const existingFeedback = await PlanFeedback.findOne({
      userId,
      planType
    });

    let savedFeedback;

    if (existingFeedback) {
      // Update existing feedback
      console.log(`Updating existing feedback for ${planType} plan from ${user.name}`);
      existingFeedback.feedback = feedback;
      existingFeedback.read = false; // Mark as unread again since it was updated
      existingFeedback.createdAt = new Date(); // Update timestamp
      // Update attachments (replace with new ones if provided, keep old if not)
      if (attachments.length > 0) {
        existingFeedback.attachments = attachments;
      }
      savedFeedback = await existingFeedback.save();
    } else {
      // Store the feedback in the dedicated feedback collection
      console.log(`Creating new feedback for ${planType} plan from ${user.name}`);
      const planFeedback = new PlanFeedback({
        userId,
        userName: user.name,
        planType,
        feedback,
        attachments,
        read: false,
        createdAt: new Date()
      });

      savedFeedback = await planFeedback.save();
    }

    console.log(`Saved feedback for ${planType} plan from ${user.name}:`, savedFeedback);

    // Find admin users to notify
    const admins = await User.find({ role: 'admin' });

    // Create notifications for admins
    if (admins.length > 0) {
      const planTypeLabel = planType.charAt(0).toUpperCase() + planType.slice(1);

      // Get WebSocket service from app
      const webSocketService = req.app.get('webSocketService') as WebSocketService;

      for (const admin of admins) {
        await createNotification(
          admin._id.toString(),
          'feedback_received',
          `${user.name} left feedback on their ${planTypeLabel} Plan.`,
          planType,
          webSocketService,
          user._id.toString() // Pass the source user ID
        );
      }
    }

    res.json({
      message: 'Feedback sent successfully',
      feedback: savedFeedback
    });
  } catch (error) {
    console.error('Handle plan feedback error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get plan feedback for admins
 */
export const getPlanFeedback = async (req: Request, res: Response): Promise<void> => {
  try {
    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user is admin
    if (authUser.role !== 'admin') {
      res.status(403).json({ message: 'Access denied: Admin privileges required' });
      return;
    }

    const planType = req.query.planType as string;
    const userId = req.query.userId as string;

    // Build query based on filters
    const query: any = {};

    if (planType && ['workout', 'meal', 'supplement'].includes(planType)) {
      query.planType = planType;
    }

    if (userId) {
      query.userId = userId;
    }

    // Get plan feedback with populated user data
    const feedback = await PlanFeedback.find(query)
      .sort({ createdAt: -1 }) // Sort by newest first
      .exec();

    res.json(feedback);
  } catch (error) {
    console.error('Get plan feedback error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get user's own feedback for a specific plan type
 */
export const getUserFeedback = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const planType = req.params.planType;

    console.log(`🔍 Getting feedback for user ${userId} and plan type ${planType}`);
    console.log('📋 Request params:', req.params);
    console.log('🔐 Auth user:', req.user ? { id: req.user._id, role: req.user.role } : 'No auth user');

    // Validate request
    if (!planType || !['workout', 'meal', 'supplement'].includes(planType)) {
      console.log('❌ Invalid plan type:', planType);
      res.status(400).json({ message: 'Invalid plan type' });
      return;
    }

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      console.log('❌ Invalid user ID:', userId);
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user has permission (must be self or admin)
    if (authUser._id.toString() !== userId && authUser.role !== 'admin') {
      console.log('❌ Access denied:', {
        authUserId: authUser._id.toString(),
        requestedUserId: userId,
        authUserRole: authUser.role
      });
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    console.log('✅ Permission check passed');

    // Find the feedback
    console.log('🔍 Searching for feedback with query:', { userId, planType });
    const feedback = await PlanFeedback.findOne({
      userId: new Types.ObjectId(userId),
      planType
    });

    console.log(`📝 Feedback found for user ${userId} and plan type ${planType}:`, feedback ? 'Found' : 'Not found');

    if (!feedback) {
      console.log('ℹ️ No feedback found - this is normal if user hasn\'t submitted feedback yet');
      res.status(404).json({ message: 'No feedback found' });
      return;
    }

    console.log('✅ Returning feedback data');
    res.json(feedback);
  } catch (error: any) {
    console.error('❌ Get user feedback error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * Update user profile (name, email, fitness goals)
 */
export const updateUserProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const { name, email, gender, fitnessGoals } = req.body;

    console.log('Update profile request:', JSON.stringify({
      userId,
      name,
      email,
      gender,
      fitnessGoals
    }, null, 2));

    // Log each fitness goals field individually to verify data
    if (fitnessGoals) {
      console.log('Received fitness goals fields:');
      console.log('- Goal:', fitnessGoals.goal);
      console.log('- Training Days:', fitnessGoals.trainingDays);
      console.log('- Current Diet:', fitnessGoals.currentDiet);
      console.log('- Current Workout:', fitnessGoals.currentWorkout);
      console.log('- Allergies:', fitnessGoals.allergies);
    }

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is admin or the requested user
    const currentUser = req.user as IUser;
    if (currentUser.role !== 'admin' && currentUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Not authorized to update this user profile' });
      return;
    }

    // Find user to update
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Log gender change separately (this will NOT trigger admin notifications)
    if (gender !== undefined) {
      console.log(`Gender update: ${user.gender} → ${gender}`);
    }

    // Log current user fitness goals before update
    console.log('Current user fitness goals before update:',
      user.fitnessGoals ? JSON.stringify(user.fitnessGoals, null, 2) : 'None');

    // Check for changes to fitness goals
    const fitnessGoalsChanged = fitnessGoals &&
      (
        JSON.stringify(user.fitnessGoals) !== JSON.stringify(fitnessGoals) ||
        !user.fitnessGoals // First time setting fitness goals
      );

    // Track which specific fitness goal fields were changed
    const changedFields = [];

    if (fitnessGoals && user.fitnessGoals) {
      if (fitnessGoals.goal !== user.fitnessGoals.goal) {
        changedFields.push('fitness goal');
      }
      if (fitnessGoals.trainingDays !== user.fitnessGoals.trainingDays) {
        changedFields.push('training days');
      }
      if (fitnessGoals.currentDiet !== user.fitnessGoals.currentDiet) {
        changedFields.push('diet plan');
      }
      if (fitnessGoals.currentWorkout !== user.fitnessGoals.currentWorkout) {
        changedFields.push('workout routine');
      }
      if (fitnessGoals.allergies !== user.fitnessGoals.allergies) {
        changedFields.push('food allergies');
      }
    } else if (fitnessGoals && !user.fitnessGoals) {
      // First time setting fitness goals, all fields are new
      changedFields.push('fitness profile');
    }

    console.log('Changed fitness goal fields:', changedFields);

    // Update user fields
    if (name) {
      user.name = name;
    }

    if (email) {
      // Check if email is already in use
      const existingUser = await User.findOne({ email, _id: { $ne: userId } });
      if (existingUser) {
        res.status(400).json({ message: 'Email is already in use' });
        return;
      }
      user.email = email;
    }

    if (gender !== undefined) {
      user.gender = gender;
    }

    // Update fitness goals if provided
    if (fitnessGoals) {
      // Ensure we're updating all fields and not just overwriting with potentially undefined values
      user.fitnessGoals = {
        goal: fitnessGoals.goal !== undefined ? fitnessGoals.goal : (user.fitnessGoals?.goal || ''),
        trainingDays: fitnessGoals.trainingDays !== undefined ? fitnessGoals.trainingDays : (user.fitnessGoals?.trainingDays || 3),
        currentDiet: fitnessGoals.currentDiet !== undefined ? fitnessGoals.currentDiet : (user.fitnessGoals?.currentDiet || ''),
        currentWorkout: fitnessGoals.currentWorkout !== undefined ? fitnessGoals.currentWorkout : (user.fitnessGoals?.currentWorkout || ''),
        allergies: fitnessGoals.allergies !== undefined ? fitnessGoals.allergies : (user.fitnessGoals?.allergies || '')
      };
    }

    console.log(`Updated profile for user ${user.email}`);
    console.log('User fitness goals after update:', JSON.stringify(user.fitnessGoals, null, 2));

    await user.save();

    // 🔔 IMPORTANT: Send notifications to admins ONLY if FITNESS GOALS were updated
    // Gender, name, and email changes do NOT trigger admin notifications
    // But only if the update was made by the user themselves, not by an admin
    if (fitnessGoalsChanged && currentUser.role !== 'admin') {
      // Find all admin users
      const admins = await User.find({ role: 'admin' });

      console.log(`📧 Sending fitness goals update notifications to ${admins.length} admins`);
      console.log(`📧 Changed fitness goal fields: ${changedFields.join(', ')}`);

      // Create detailed notification message
      let notificationMessage = `${user.name} has updated their fitness profile`;

      // Add details about what changed
      if (changedFields.length > 0) {
        if (changedFields.length === 1) {
          notificationMessage = `${user.name} has updated their ${changedFields[0]}`;
        } else if (changedFields.length === 2) {
          notificationMessage = `${user.name} has updated their ${changedFields[0]} and ${changedFields[1]}`;
        } else {
          const lastField = changedFields.pop();
          notificationMessage = `${user.name} has updated their ${changedFields.join(', ')} and ${lastField}`;
          // Restore the array
          changedFields.push(lastField as string);
        }
      }

      // Create notification for each admin
      for (const admin of admins) {
        // Get WebSocket service from app
        const webSocketService = req.app.get('webSocketService') as WebSocketService;

        await createNotification(
          admin._id.toString(),
          'profile_update',
          notificationMessage,
          'profile',
          webSocketService,
          user._id.toString() // Pass the source user ID
        );
      }
    } else {
      if (currentUser.role === 'admin') {
        console.log('💼 Admin updating profile - no notifications sent');
      } else if (!fitnessGoalsChanged) {
        console.log('📝 Profile updated (name/email/gender only) - no admin notifications sent');
      }
    }

    // Return updated user without password
    const updatedUser = await User.findById(userId).select('-password');
    res.json(updatedUser);
  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get fresh plan content for a specific plan type
 */
export const getUserPlanContent = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const planType = req.params.planType;

    console.log(`Getting fresh ${planType} plan for user ${userId}`);

    // Validate request
    if (!planType || !['workout', 'meal', 'supplement'].includes(planType)) {
      res.status(400).json({ message: 'Invalid plan type' });
      return;
    }

    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user has permission (must be self or admin)
    if (authUser._id.toString() !== userId && authUser.role !== 'admin') {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Find the user
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Get the plan content based on type
    let planContent = '';
    if (planType === 'workout') {
      planContent = user.workoutPlan || '';
    } else if (planType === 'meal') {
      planContent = user.mealPlan || '';
    } else if (planType === 'supplement') {
      planContent = user.supplementPlan || '';
    }

    res.json({ planContent });
  } catch (error) {
    console.error('Get user plan content error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Handle progress feedback submission
 */
export const handleProgressFeedback = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const { feedback } = req.body;

    // Validate request
    if (!feedback || feedback.trim().length === 0) {
      res.status(400).json({ message: 'Feedback content is required' });
      return;
    }

    // Get authenticated user
    const currentUser = req.user as IUser;

    // Check if user has permission (admin or self)
    if (currentUser.role !== 'admin' && currentUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Find user to get name
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Process file attachment if present (from multer memory storage)
    const attachments: { url: string; fileName: string; fileType: string }[] = [];
    const uploadedFile = req.file as Express.Multer.File | undefined;
    if (uploadedFile) {
      try {
        // Upload to Cloudinary with correct resource_type (image vs raw)
        const cloudResult = await uploadFeedbackToCloudinary(uploadedFile);
        attachments.push({
          url: cloudResult.secure_url,
          fileName: uploadedFile.originalname,
          fileType: uploadedFile.mimetype
        });
        console.log('Progress feedback file attachment uploaded:', { fileName: uploadedFile.originalname, url: cloudResult.secure_url });
      } catch (uploadErr) {
        console.error('Failed to upload progress attachment to Cloudinary:', uploadErr);
        res.status(500).json({ message: 'Failed to upload attachment' });
        return;
      }
    }

    // Create progress feedback record
    const progressFeedback = new ProgressFeedback({
      userId: user._id,
      userName: user.name,
      feedback: feedback.trim(),
      attachments,
      createdAt: new Date(),
      read: false
    });

    // Save feedback
    await progressFeedback.save();

    // 🔔 Send real-time notifications to admins if a user submitted progress feedback
    if (currentUser.role === 'user') {
      // Find admin users to notify
      const admins = await User.find({ role: 'admin' });

      if (admins.length > 0) {
        // Get WebSocket service from app
        const webSocketService = req.app.get('webSocketService') as WebSocketService;

        for (const admin of admins) {
          await createNotification(
            admin._id.toString(),
            'profile_update',
            `${user.name} submitted progress feedback`,
            'progress_feedback',
            webSocketService,
            user._id.toString()
          );
        }
      }
    }

    res.status(201).json({
      message: 'Progress feedback submitted successfully',
      feedback: {
        _id: progressFeedback._id,
        userId: progressFeedback.userId,
        userName: progressFeedback.userName,
        feedback: progressFeedback.feedback,
        attachments: progressFeedback.attachments,
        createdAt: progressFeedback.createdAt,
        read: progressFeedback.read
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error', details: error.message });
  }
};

/**
 * Get progress feedback (admin only)
 */
export const getProgressFeedback = async (req: Request, res: Response): Promise<void> => {
  try {
    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user is admin
    if (authUser.role !== 'admin') {
      console.log('❌ Access denied: user is not admin');
      res.status(403).json({ message: 'Access denied. Admin only.' });
      return;
    }

    // Get query parameters
    const { userId } = req.query;

    // Build query
    const query: any = {};
    if (userId) {
      query.userId = userId;
    }

    console.log('🔍 Fetching progress feedback with query:', query);

    // Get progress feedback
    const feedback = await ProgressFeedback.find(query)
      .sort({ createdAt: -1 })
      .lean();

    console.log(`✅ Found ${feedback.length} progress feedback records`);

    res.json(feedback);
  } catch (error: any) {
    console.error('❌ Get progress feedback error:', error);
    res.status(500).json({ message: 'Server error', details: error.message });
  }
};

/**
 * Get user's own progress feedback
 */
export const getUserProgressFeedback = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;

    // Get authenticated user
    const authUser = req.user as IUser;

    // Check if user has permission (admin or self)
    if (authUser.role !== 'admin' && authUser._id.toString() !== userId) {
      console.log('❌ Permission denied: user not admin and not accessing own feedback');
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    console.log('🔍 Fetching progress feedback for user:', userId);

    // Get user's progress feedback
    const feedback = await ProgressFeedback.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    console.log(`✅ Found ${feedback.length} progress feedback records for user`);

    res.json(feedback);
  } catch (error: any) {
    console.error('❌ Get user progress feedback error:', error);
    res.status(500).json({ message: 'Server error', details: error.message });
  }
};

/**
 * Change user password
 */
export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Get authenticated user
    const authUser = req.user as IUser;

    // Validate request body
    if (!currentPassword || !newPassword) {
      res.status(400).json({ message: 'Current password and new password are required' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ message: 'New password must be at least 6 characters long' });
      return;
    }

    // Find the user in database to get the current password hash
    const user = await User.findById(authUser._id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);

    if (!isCurrentPasswordValid) {
      res.status(400).json({ message: 'Current password is incorrect' });
      return;
    }

    // Update password (will be hashed by the pre-save middleware)
    user.password = newPassword;
    await user.save();

    console.log(`✅ Password changed successfully for user: ${user.email}`);

    res.json({ message: 'Password changed successfully' });
  } catch (error: any) {
    console.error('❌ Change password error:', error);
    res.status(500).json({ message: 'Server error', details: error.message });
  }
};

/**
 * Update user AI group (admin only)
 */
export const updateUserAiGroup = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const { aiGroup } = req.body;

    // Get authenticated user
    const authUser = req.user as IUser;

    // Validate AI group
    if (!aiGroup || !['noai', 'vip', 'ai'].includes(aiGroup)) {
      res.status(400).json({ message: 'Invalid AI group. Must be "noai", "vip", or "ai"' });
      return;
    }

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Find user to update
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Prevent changing admin users
    if (user.role === 'admin') {
      res.status(400).json({ message: 'Cannot assign AI groups to admin users' });
      return;
    }

    // Update user's AI group
    user.aiGroup = aiGroup;
    user.aiGroupAssignedBy = authUser._id;
    user.aiGroupAssignedAt = new Date();

    await user.save();

    console.log(`✅ User ${user.name} assigned to AI group: ${aiGroup} by admin ${authUser.name}`);

    res.json({
      message: 'User AI group updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        aiGroup: user.aiGroup,
        aiGroupAssignedAt: user.aiGroupAssignedAt
      }
    });
  } catch (error: any) {
    console.error('❌ Update user AI group error:', error);
    res.status(500).json({ message: 'Server error', details: error.message });
  }
};

/**
 * Get users by AI group (admin only)
 */
export const getUsersByGroup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { group } = req.params;

    // Validate group parameter
    if (group !== 'all' && !['noai', 'vip', 'ai'].includes(group)) {
      res.status(400).json({ message: 'Invalid group. Must be "all", "noai", "vip", or "ai"' });
      return;
    }

    // Build query
    let query: any = { role: 'user' }; // Only return users, not admins

    if (group !== 'all') {
      query.aiGroup = group;
    }

    // 🚀 OPTIMIZED: Only fetch needed fields for AI group display (MUST include plan fields for admin dashboard)
    const users = await User.find(query)
      .select('name email gender aiGroup aiGroupAssignedAt registrationDate subscriptionStatus workoutPlan mealPlan supplementPlan')
      .lean() // Faster queries
      .sort({ aiGroupAssignedAt: -1, registrationDate: -1 }); // Recent assignments first

    console.log(`✅ Retrieved ${users.length} users for group: ${group} (optimized projection)`);

    res.json(users);
  } catch (error: any) {
    console.error('❌ Get users by group error:', error);
    res.status(500).json({ message: 'Server error', details: error.message });
  }
}; 