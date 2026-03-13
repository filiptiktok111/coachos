import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getFreshPlanData } from '../services/authService';
import { PlanType } from '../types';

// Custom hook for plan data with smart caching
export const usePlanData = (userId: string, planType: PlanType, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['plan', userId, planType],
    queryFn: () => getFreshPlanData(userId, planType),
    staleTime: 10 * 60 * 1000, // 10 minutes cache for plans
    enabled: enabled && !!userId && !!planType,
    retry: 2,
  });
};

// Hook to invalidate plan cache (used when receiving WebSocket notifications)
export const useInvalidatePlanCache = () => {
  const queryClient = useQueryClient();
  
  const invalidatePlan = (userId: string, planType: PlanType) => {
    console.log(`🔄 Invalidating cache for ${planType} plan (user: ${userId})`);
    queryClient.invalidateQueries({ queryKey: ['plan', userId, planType] });
  };
  
  const invalidateAllPlans = (userId: string) => {
    console.log(`🔄 Invalidating all plan caches for user: ${userId}`);
    queryClient.invalidateQueries({ queryKey: ['plan', userId] });
  };
  
  return { invalidatePlan, invalidateAllPlans };
}; 