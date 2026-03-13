import api from './api';
import { AuthUser, PlanType } from '../types';

// 🚀 API REQUEST BATCHING: Combine multiple dashboard calls into one
export interface DashboardData {
  user: AuthUser;
  notifications: {
    workout: number;
    meal: number;
    supplement: number;
  };
  plans: {
    workout: string;
    meal: string;
    supplement: string;
  };
}

// Batch dashboard data loading (user + notifications + plans)
export const getDashboardData = async (userId: string): Promise<DashboardData> => {
  console.log('🚀 BatchService: Loading dashboard data in single request...');
  const startTime = Date.now();
  
  try {
    const response = await api.get(`/api/dashboard/${userId}`);
    const duration = Date.now() - startTime;
    console.log(`✅ BatchService: Dashboard data loaded in ${duration}ms (batched)`);
    return response.data;
  } catch (error) {
    console.error('❌ BatchService: Failed to load dashboard data:', error);
    throw error;
  }
};

// 🚀 API REQUEST BATCHING: Combine admin dashboard calls
export interface AdminDashboardData {
  users: AuthUser[];
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalFeedback: number;
    unreadNotifications: number;
  };
  recentFeedback: any[];
}

export const getAdminDashboardData = async (): Promise<AdminDashboardData> => {
  console.log('🚀 BatchService: Loading admin dashboard data in single request...');
  const startTime = Date.now();
  
  try {
    const response = await api.get('/api/admin/dashboard');
    const duration = Date.now() - startTime;
    console.log(`✅ BatchService: Admin dashboard data loaded in ${duration}ms (batched)`);
    return response.data;
  } catch (error) {
    console.error('❌ BatchService: Failed to load admin dashboard data:', error);
    throw error;
  }
};

// 🚀 API REQUEST BATCHING: Batch user profile data
export interface ProfileData {
  user: AuthUser;
  measurements: any[];
  progressPhotos: any[];
  subscriptionStatus: any;
}

export const getProfileData = async (userId: string): Promise<ProfileData> => {
  console.log('🚀 BatchService: Loading profile data in single request...');
  const startTime = Date.now();
  
  try {
    const response = await api.get(`/api/profile/${userId}`);
    const duration = Date.now() - startTime;
    console.log(`✅ BatchService: Profile data loaded in ${duration}ms (batched)`);
    return response.data;
  } catch (error) {
    console.error('❌ BatchService: Failed to load profile data:', error);
    throw error;
  }
};

// Request deduplication for identical concurrent requests
const pendingRequests = new Map<string, Promise<any>>();

export const deduplicatedRequest = async <T>(
  key: string, 
  requestFn: () => Promise<T>
): Promise<T> => {
  // If same request is already pending, return the existing promise
  if (pendingRequests.has(key)) {
    console.log(`🔄 BatchService: Deduplicating request for ${key}`);
    return pendingRequests.get(key)!;
  }

  // Create new request and store promise
  const promise = requestFn().finally(() => {
    // Remove from pending requests when completed
    pendingRequests.delete(key);
  });

  pendingRequests.set(key, promise);
  return promise;
}; 