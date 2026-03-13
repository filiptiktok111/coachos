import { Request, Response } from 'express';
import Notification, { INotification } from '../models/Notification';
import User, { IUser } from '../models/User';
import { Types } from 'mongoose';
import WebSocketService from '../services/websocket.service';
import { sendPushNotification } from '../services/push.service';

/**
 * Get user's notifications
 */
export const getUserNotifications = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.userId;

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is authorized to view these notifications
    const currentUser = req.user as IUser;
    if (currentUser._id.toString() !== userId && currentUser.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized to access these notifications' });
      return;
    }

    // Get notifications
    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 }) // Sort by newest first
      .exec();

    res.json(notifications);
  } catch (error) {
    console.error('Get user notifications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * 🆕 Get all notifications with pagination (for notifications page)
 */
export const getAllNotificationsPaginated = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const readStatus = req.query.readStatus as string; // 'read' | 'unread' | undefined (all)
    const type = req.query.type as string; // notification type filter

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is authorized
    const currentUser = req.user as IUser;
    if (currentUser._id.toString() !== userId && currentUser.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized to access these notifications' });
      return;
    }

    // Build query
    const query: any = { userId: new Types.ObjectId(userId) };

    // Filter by read status
    if (readStatus === 'read') {
      query.read = true;
    } else if (readStatus === 'unread') {
      query.read = false;
    }

    // Filter by type
    if (type && type !== 'all') {
      query.type = type;
    }

    // Get total count for pagination
    const totalCount = await Notification.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Get paginated notifications
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();

    res.json({
      notifications,
      currentPage: page,
      totalPages,
      totalCount,
      hasMore: page < totalPages
    });
  } catch (error) {
    console.error('Get paginated notifications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Create a notification and emit WebSocket event
 */
export const createNotification = async (
  userId: string,
  type: 'plan_update' | 'feedback_received' | 'profile_update' | 'new_user_registration',
  message: string,
  planType?: string,
  webSocketService?: WebSocketService,
  sourceUserId?: string
): Promise<INotification | null> => {
  try {
    // Validate user
    const user = await User.findById(userId);
    if (!user) {
      console.error(`Failed to create notification: User ${userId} not found`);
      return null;
    }

    // Create notification
    const notification = new Notification({
      userId,
      sourceUserId: sourceUserId ? new Types.ObjectId(sourceUserId) : undefined,
      type,
      message,
      read: false,
      planType,
      createdAt: new Date()
    });

    await notification.save();
    console.log(`🔔 Created ${type} notification for user ${userId}`);

    // 🚀 EMIT WEBSOCKET EVENTS for real-time notifications
    if (webSocketService) {
      // Emit to specific user for general notifications
      webSocketService.emitNewNotification(userId, notification);

      // If it's a feedback notification, new user registration, or profile update, emit to all admins
      if (type === 'feedback_received' || type === 'new_user_registration' || type === 'profile_update') {
        webSocketService.emitAdminNotification(notification);
      }

      // 🔢 EMIT NOTIFICATION COUNT UPDATE
      // Get updated notification counts for the user
      const counts = await Notification.aggregate([
        { $match: { userId: new Types.ObjectId(userId), read: false } },
        {
          $group: {
            _id: '$planType',
            count: { $sum: 1 }
          }
        }
      ]);

      // Format counts for WebSocket emission
      const notificationCounts: Record<string, number> = {
        workout: 0,
        meal: 0,
        supplement: 0,
        profile: 0,
        registration: 0
      };

      // Calculate total and individual counts
      let totalCount = 0;
      counts.forEach((item: any) => {
        if (item._id && ['workout', 'meal', 'supplement', 'profile', 'registration'].includes(item._id)) {
          notificationCounts[item._id] = item.count;
          totalCount += item.count;
        }
      });

      // Add total count
      notificationCounts.total = totalCount;

      console.log(`📊 Calculated notification counts for user ${userId}:`, notificationCounts);

      // Emit count update to user
      webSocketService.emitNotificationCountUpdate(userId, notificationCounts);

      console.log(`📡 Emitted WebSocket events for ${type} notification and count updates`);

      // 📲 SEND PUSH NOTIFICATION
      try {
        await sendPushNotification(userId, {
          title: 'New notification',
          body: message,
          data: {
            url: type === 'plan_update' ? `/plans/${planType}` : '/',
            type
          }
        });
      } catch (pushError) {
        console.error('Failed to send push notification:', pushError);
      }
    } else {
      console.warn(`⚠️ WebSocket service not available for notification emission`);
    }

    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
};

/**
 * Mark notifications as read
 */
export const markNotificationsAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.userId;
    const { notificationIds, planType } = req.body;

    console.log('🔔 Mark notifications as read request:', {
      userId,
      notificationIds,
      planType,
      bodyType: typeof req.body,
      body: req.body
    });

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      console.error('❌ Invalid user ID:', userId);
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is authorized
    const currentUser = req.user as IUser;
    if (currentUser._id.toString() !== userId && currentUser.role !== 'admin') {
      console.error('❌ Not authorized:', {
        currentUserId: currentUser._id.toString(),
        targetUserId: userId,
        currentUserRole: currentUser.role
      });
      res.status(403).json({ message: 'Not authorized to update these notifications' });
      return;
    }

    // Build query
    const query: any = { userId: new Types.ObjectId(userId) };

    // If specific notification IDs are provided
    if (notificationIds && Array.isArray(notificationIds) && notificationIds.length > 0) {
      // Validate and convert notification IDs
      const validIds = notificationIds.filter(id => Types.ObjectId.isValid(id));
      if (validIds.length !== notificationIds.length) {
        console.error('❌ Some notification IDs are invalid:', {
          provided: notificationIds,
          valid: validIds
        });
      }
      if (validIds.length > 0) {
        query._id = { $in: validIds.map(id => new Types.ObjectId(id)) };
      }
    }

    // If planType is specified
    if (planType) {
      query.planType = planType;
    }

    console.log('🔍 Query to execute:', query);

    // Update notifications
    const result = await Notification.updateMany(query, { $set: { read: true } });

    console.log('✅ Update result:', {
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount
    });

    res.json({
      message: 'Notifications marked as read',
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount
    });
  } catch (error: any) {
    console.error('❌ Mark notifications as read error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * Delete notifications
 */
export const deleteNotifications = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.userId;
    const { notificationIds } = req.body;

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is authorized
    const currentUser = req.user as IUser;
    if (currentUser._id.toString() !== userId && currentUser.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized to delete these notifications' });
      return;
    }

    // Build query
    const query: any = { userId };

    // If specific notification IDs are provided
    if (notificationIds && Array.isArray(notificationIds) && notificationIds.length > 0) {
      query._id = { $in: notificationIds };
    }

    // Delete notifications
    await Notification.deleteMany(query);

    res.json({ message: 'Notifications deleted' });
  } catch (error) {
    console.error('Delete notifications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * 🚀 OPTIMIZED: Count unread notifications for a user with performance monitoring
 */
export const countUnreadNotifications = async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();

  try {
    const userId = req.params.userId;

    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // Check if current user is authorized
    const currentUser = req.user as IUser;
    if (currentUser._id.toString() !== userId && currentUser.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized to access these notifications' });
      return;
    }

    // 🚀 OPTIMIZED: Count unread notifications with improved aggregation
    const userObjectId = new Types.ObjectId(userId);
    const counts = await Notification.aggregate([
      {
        $match: {
          userId: userObjectId,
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

    // Format response
    const result: Record<string, number> = {
      total: 0,
      workout: 0,
      meal: 0,
      supplement: 0,
      profile: 0,
      registration: 0
    };

    // Calculate individual counts and total
    counts.forEach((item: any) => {
      const planType = item._id;
      const count = item.count;

      if (planType && ['workout', 'meal', 'supplement', 'profile', 'registration'].includes(planType)) {
        result[planType] = count;
        result.total += count;
      } else if (!planType) {
        // Handle notifications without planType (legacy data)
        result.total += count;
      }
    });

    const executionTime = Date.now() - startTime;
    console.log(`📊 Notification counts for user ${userId} (${executionTime}ms):`, result);

    // 🚀 OPTIMIZATION: Log slow queries for monitoring
    if (executionTime > 100) {
      console.warn(`⚠️ Slow notification count query: ${executionTime}ms for user ${userId}`);
    }

    res.json(result);
  } catch (error) {
    const executionTime = Date.now() - startTime;
    console.error(`❌ Count unread notifications error (${executionTime}ms):`, error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Create notifications for all admins about new user registration
 */
export const notifyAdminsOfNewUser = async (
  newUser: IUser,
  webSocketService?: WebSocketService
): Promise<void> => {
  try {
    // Find all admin users
    const admins = await User.find({ role: 'admin' });

    if (admins.length === 0) {
      console.log('No admin users found to notify');
      return;
    }

    const message = `${newUser.name} is a new client!`;

    // Create notification for each admin
    const notificationPromises = admins.map(admin =>
      createNotification(
        admin._id.toString(),
        'new_user_registration',
        message,
        'registration',
        webSocketService,
        newUser._id.toString()  // Pass new user's ID so frontend can identify them
      )
    );

    await Promise.all(notificationPromises);
    console.log(`🎉 Notified ${admins.length} admin(s) about new user registration: ${newUser.name}`);
  } catch (error) {
    console.error('Error notifying admins of new user:', error);
  }
}; 