import api from './api';
import { NotificationType, PlanType } from '../types';

export interface Notification {
  _id: string;
  userId: string;
  type: NotificationType;
  message: string;
  read: boolean;
  planType?: PlanType;
  createdAt: string;
}

export interface NotificationCount {
  total: number;
  [key: string]: number;
}

// 🚀 OPTIMIZATION: Cache for notification counts
interface CacheEntry {
  data: Record<string, number>;
  timestamp: number;
  expires: number;
}

const notificationCache = new Map<string, CacheEntry>();
const pendingRequests = new Map<string, Promise<Record<string, number>>>();

// Cache duration: 2 minutes
const CACHE_DURATION = 2 * 60 * 1000;

// 🚀 OPTIMIZATION: Clear expired cache entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of notificationCache.entries()) {
    if (now > entry.expires) {
      notificationCache.delete(key);
    }
  }
}, 60000); // Clean up every minute

/**
 * Get user notifications
 */
export const getUserNotifications = async (userId: string): Promise<any[]> => {
  try {
    console.log(`Fetching notifications for user ${userId}`);
    const response = await api.get(`/api/notifications/${userId}`);
    console.log(`Received ${response.data.length} notifications:`, response.data);
    return response.data;
  } catch (error: any) {
    console.error('Get user notifications error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get notifications');
  }
};

/**
 * 🚀 OPTIMIZED: Count unread notifications with caching and deduplication
 */
export const countUnreadNotifications = async (userId: string): Promise<Record<string, number>> => {
  const cacheKey = `notifications-count-${userId}`;
  const now = Date.now();
  
  // Check cache first
  const cachedEntry = notificationCache.get(cacheKey);
  if (cachedEntry && now < cachedEntry.expires) {
    console.log(`📋 Using cached notification counts for user ${userId}:`, cachedEntry.data);
    return cachedEntry.data;
  }
  
  // Check if there's already a pending request for this user
  const pendingRequest = pendingRequests.get(cacheKey);
  if (pendingRequest) {
    console.log(`⏳ Deduplicating notification count request for user ${userId}`);
    return pendingRequest;
  }
  
  // Create new request
  const requestPromise = async (): Promise<Record<string, number>> => {
    try {
      console.log(`🔄 Fetching fresh notification counts for user ${userId}`);
      const response = await api.get(`/api/notifications/${userId}/count`);
      console.log('📊 Notification count response:', response.data);
      
      // Cache the result
      const cacheEntry: CacheEntry = {
        data: response.data,
        timestamp: now,
        expires: now + CACHE_DURATION
      };
      notificationCache.set(cacheKey, cacheEntry);
      console.log(`💾 Cached notification counts for user ${userId} (expires in ${CACHE_DURATION/1000}s)`);
      
      return response.data;
    } catch (error: any) {
      console.error('Count unread notifications error:', error);
      throw new Error(error.response?.data?.message || 'Failed to count notifications');
    } finally {
      // Remove from pending requests
      pendingRequests.delete(cacheKey);
    }
  };
  
  const promise = requestPromise();
  pendingRequests.set(cacheKey, promise);
  
  return promise;
};

/**
 * 🚀 OPTIMIZATION: Invalidate notification cache when notifications are updated
 */
export const invalidateNotificationCache = (userId: string): void => {
  const cacheKey = `notifications-count-${userId}`;
  notificationCache.delete(cacheKey);
  console.log(`🗑️ Invalidated notification cache for user ${userId}`);
};

/**
 * 🚀 OPTIMIZATION: Preload notification counts (for dashboard optimization)
 */
export const preloadNotificationCounts = async (userId: string): Promise<void> => {
  try {
    await countUnreadNotifications(userId);
    console.log(`🚀 Preloaded notification counts for user ${userId}`);
  } catch (error) {
    console.warn(`Failed to preload notification counts for user ${userId}:`, error);
  }
};

/**
 * 🚀 OPTIMIZED: Mark notifications as read with automatic cache invalidation
 */
export const markNotificationsAsRead = async (
  userId: string,
  notificationIds?: string[],
  planType?: PlanType
): Promise<void> => {
  try {
    await api.post(`/api/notifications/${userId}/mark-read`, {
      notificationIds,
      planType
    });
    
    // 🚀 OPTIMIZATION: Automatically invalidate cache after marking as read
    invalidateNotificationCache(userId);
    console.log(`✅ Marked notifications as read and invalidated cache for user ${userId}`);
  } catch (error: any) {
    console.error('Mark notifications as read error:', error);
    throw new Error(error.response?.data?.message || 'Failed to mark notifications as read');
  }
};

/**
 * Delete notifications
 */
export const deleteNotifications = async (
  userId: string,
  notificationIds?: string[]
): Promise<void> => {
  try {
    await api.delete(`/api/notifications/${userId}`, {
      data: { notificationIds }
    });
  } catch (error: any) {
    console.error('Delete notifications error:', error);
    throw new Error(error.response?.data?.message || 'Failed to delete notifications');
  }
}; 