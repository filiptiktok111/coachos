import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getDashboardData, getAdminDashboardData, getProfileData } from '../services/batchService';

// 🚀 BATCHED API HOOKS: React Query hooks for batched requests with smart caching

// User dashboard data hook
export const useDashboardData = (userId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['dashboard', userId],
    queryFn: () => getDashboardData(userId),
    staleTime: 2 * 60 * 1000, // 2 minutes cache for dashboard data
    enabled: enabled && !!userId,
    retry: 2,
    refetchOnWindowFocus: false,
  });
};

// Admin dashboard data hook
export const useAdminDashboardData = (enabled: boolean = true) => {
  return useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => getAdminDashboardData(),
    staleTime: 1 * 60 * 1000, // 1 minute cache for admin data (more dynamic)
    enabled,
    retry: 2,
    refetchOnWindowFocus: false,
  });
};

// Profile data hook
export const useProfileData = (userId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfileData(userId),
    staleTime: 5 * 60 * 1000, // 5 minutes cache for profile data
    enabled: enabled && !!userId,
    retry: 2,
    refetchOnWindowFocus: false,
  });
};

// Hook to invalidate batched data caches
export const useInvalidateBatchedData = () => {
  const queryClient = useQueryClient();
  
  const invalidateDashboard = (userId: string) => {
    console.log(`🔄 Invalidating dashboard cache for user: ${userId}`);
    queryClient.invalidateQueries({ queryKey: ['dashboard', userId] });
  };
  
  const invalidateAdminDashboard = () => {
    console.log('🔄 Invalidating admin dashboard cache');
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
  };
  
  const invalidateProfile = (userId: string) => {
    console.log(`🔄 Invalidating profile cache for user: ${userId}`);
    queryClient.invalidateQueries({ queryKey: ['profile', userId] });
  };
  
  return { 
    invalidateDashboard, 
    invalidateAdminDashboard, 
    invalidateProfile 
  };
}; 