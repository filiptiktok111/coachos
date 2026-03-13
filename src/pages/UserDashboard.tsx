import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BottomNav, { UserTab } from '../components/BottomNav';
import SubscriptionGuard from '../components/SubscriptionGuard';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import { useInvalidatePlanCache } from '../hooks/usePlanData';
import { Dumbbell, Utensils, Pill as Pills, User, TrendingUp, MessageCircle, ChevronDown, ChevronUp, ClipboardList, AlertTriangle, Clock, Bell, BellOff } from 'lucide-react';
import { isPushSupported, getSubscription, subscribeToPush, unsubscribeFromPush } from '../utils/pushNotificationUtils';
import PlanModal from '../components/PlanModal';
import ProgressTracker from '../components/ProgressTracker';
import UserChatInterface from '../components/UserChatInterface';
import UserSubscriptionSection from '../components/UserSubscriptionSection';
import { updateUserProgress, getFreshPlanData, checkSubscriptionStatus } from '../services/authService';
import { countUnreadNotifications, markNotificationsAsRead, invalidateNotificationCache, preloadNotificationCounts } from '../services/notificationService';
import { getChatContacts } from '../services/chatService';
import { UserMeasurements, ProgressPhotos, PlanType } from '../types';
import NotificationBadge from '../components/NotificationBadge';
import { getDashboardData, deduplicatedRequest } from '../services/batchService';
import { useNotifications } from '../context/NotificationContext';


const UserDashboard: React.FC = () => {
  const location = useLocation();
  const { user, refreshUserData, updateUser } = useAuth();
  const { onNewNotification, offNewNotification, onNotificationCountUpdate, offNotificationCountUpdate, isConnected } = useWebSocket();
  const { invalidatePlan } = useInvalidatePlanCache();
  const [selectedPlan, setSelectedPlan] = useState<{
    type: PlanType;
    title: string;
    content: string;
    icon: React.ElementType;
    color: string;
    description: string;
  } | null>(null);
  const [planNotifications, setPlanNotifications] = useState({
    workout: 0,
    meal: 0,
    supplement: 0
  });
  const [planContents, setPlanContents] = useState({
    workout: '',
    meal: '',
    supplement: ''
  });
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  // Push notification state
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);

  // Check if we're on mobile (screen width < 768px)
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Check on mount
    checkIsMobile();

    // Listen for resize events
    window.addEventListener('resize', checkIsMobile);

    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

  // Set default expanded states based on screen size
  const [isChatExpanded, setIsChatExpanded] = useState(false);
  const [isProgressExpanded, setIsProgressExpanded] = useState(false);
  const [isPlansExpanded, setIsPlansExpanded] = useState(!isMobile); // true on desktop, false on mobile

  // Mobile tab navigation state
  const [activeMobileTab, setActiveMobileTab] = useState<UserTab>('plans');

  // Unread chat messages from admin
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Get notification context for unread count
  const { totalUnreadCount } = useNotifications();

  // Update plans expanded state when screen size changes
  useEffect(() => {
    if (isMobile) {
      setIsPlansExpanded(false);
    } else {
      setIsPlansExpanded(true);
    }
  }, [isMobile]);

  // 📱 Read activeTab from navigation state (for navigation from profile page)
  useEffect(() => {
    const state = location.state as { activeTab?: UserTab } | null;
    if (state?.activeTab && ['plans', 'chat', 'progress', 'subscription'].includes(state.activeTab)) {
      setActiveMobileTab(state.activeTab);
      // Clear the state to prevent it from being re-used on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const [subscriptionStatus, setSubscriptionStatus] = useState<{
    isActive: boolean;
    subscriptionStatus: string;
    daysRemaining: number;
    subscriptionEndDate?: string;
  } | null>(null);

  // Initialize plan contents from user data when available
  useEffect(() => {
    if (user) {
      setPlanContents({
        workout: user.workoutPlan || '',
        meal: user.mealPlan || '',
        supplement: user.supplementPlan || ''
      });
    }
  }, [user]);

  // Function to fetch fresh plan content from server
  const refreshPlanData = async (planType: 'workout' | 'meal' | 'supplement') => {
    if (!user) return;

    try {
      console.log(`Fetching fresh ${planType} plan data`);
      const freshContent = await getFreshPlanData(user.id, planType);

      // Update the specific plan content only
      setPlanContents(prev => ({
        ...prev,
        [planType]: freshContent
      }));
    } catch (err) {
      console.error(`Failed to fetch ${planType} plan data:`, err);
    }
  };

  // 🚀 OPTIMIZED: Batched API call for faster loading
  const loadDashboardData = async () => {
    if (!user) return;

    try {
      setLoadingNotifications(true);
      console.log('🚀 UserDashboard: Loading dashboard data with batched API call...');

      // Use request deduplication to prevent duplicate calls
      const dashboardData = await deduplicatedRequest(
        `dashboard-${user.id}`,
        () => getDashboardData(user.id)
      );

      // 🆕 ENHANCED: Log notification data for offline user debugging
      console.log('📊 UserDashboard: Dashboard data received:', {
        notifications: dashboardData.notifications,
        planSizes: {
          workout: dashboardData.plans.workout.length,
          meal: dashboardData.plans.meal.length,
          supplement: dashboardData.plans.supplement.length
        }
      });

      // Update all state from single response
      setPlanNotifications(dashboardData.notifications);

      // Fetch unread chat messages from admin
      try {
        const contacts = await getChatContacts();
        const adminContact = contacts.find(c => c.role === 'admin');
        if (adminContact && adminContact.unreadCount > 0) {
          setUnreadChatCount(adminContact.unreadCount);
        } else {
          setUnreadChatCount(0);
        }
      } catch (chatError) {
        console.error('Failed to get chat unread count:', chatError);
      }

      // 🆕 ENHANCED: Check if user missed notifications while offline
      const totalNotifications = dashboardData.notifications.workout + dashboardData.notifications.meal + dashboardData.notifications.supplement;
      if (totalNotifications > 0) {
        console.log(`🔔 UserDashboard: User has ${totalNotifications} unread notification(s) from dashboard data - may have been offline during plan updates`);
        console.log('📋 UserDashboard: Notification breakdown:', dashboardData.notifications);
      }

      // Update plan data in cache
      setPlanContents(prev => ({
        ...prev,
        workout: dashboardData.plans.workout,
        meal: dashboardData.plans.meal,
        supplement: dashboardData.plans.supplement
      }));

      console.log('✅ UserDashboard: Dashboard data loaded successfully (batched)');
    } catch (err) {
      console.error('❌ UserDashboard: Failed to load dashboard data:', err);
      // Fallback to individual API calls if batched call fails
      console.log('🔄 UserDashboard: Falling back to individual API calls...');
      await fetchNotifications();
    } finally {
      setLoadingNotifications(false);
    }
  };

  // Check subscription status for expiry warning (with caching like SubscriptionGuard)
  const checkSubscriptionExpiry = async () => {
    if (!user) return;

    try {
      // Use same cache key and duration as SubscriptionGuard
      const CACHE_KEY = 'subscription_status_cache';
      const CACHE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

      // Try to get cached status first
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        try {
          const cachedData = JSON.parse(cached);
          const now = Date.now();
          const cacheAge = now - cachedData.timestamp;

          // Check if cache is still valid and for the same user
          if (cacheAge < CACHE_DURATION_MS && cachedData.userEmail === user.email) {
            console.log('📊 UserDashboard: Using cached subscription status for expiry warning');
            setSubscriptionStatus(cachedData.status);
            return;
          }
        } catch (error) {
          console.error('Failed to parse cached subscription status:', error);
        }
      }

      // No valid cache found - fetch from API (this will also cache it via SubscriptionGuard)
      console.log('📊 UserDashboard: Fetching fresh subscription status for expiry warning');
      const status = await checkSubscriptionStatus();
      console.log('📊 UserDashboard: Subscription status received:', status);
      console.log('📊 UserDashboard: Days remaining:', status.daysRemaining);
      console.log('📊 UserDashboard: Is active:', status.isActive);
      console.log('📊 UserDashboard: Status type:', status.subscriptionStatus);
      setSubscriptionStatus(status);
    } catch (err) {
      console.error('Failed to check subscription status:', err);
    }
  };

  // Keep original fetchNotifications as fallback
  const fetchNotifications = async () => {
    if (!user) return;

    try {
      setLoadingNotifications(true);
      console.log('📥 UserDashboard: Fetching notifications from database for user:', user.id);

      const notifs = await countUnreadNotifications(user.id);
      console.log('📊 UserDashboard: Fetched notification counts from database:', notifs);

      // 🆕 ENHANCED: Always update notification counts from database (for offline users)
      const newNotificationCounts = {
        workout: notifs.workout || 0,
        meal: notifs.meal || 0,
        supplement: notifs.supplement || 0
      };

      console.log('📊 UserDashboard: Setting notification counts from database:', newNotificationCounts);
      setPlanNotifications(newNotificationCounts);

      // Check if there are new notifications for specific plan types and refresh only those plans
      if (notifs.workout > 0 && planNotifications.workout === 0) {
        console.log('🔄 UserDashboard: New workout notifications detected - refreshing workout plan');
        refreshPlanData('workout');
      }
      if (notifs.meal > 0 && planNotifications.meal === 0) {
        console.log('🔄 UserDashboard: New meal notifications detected - refreshing meal plan');
        refreshPlanData('meal');
      }
      if (notifs.supplement > 0 && planNotifications.supplement === 0) {
        console.log('🔄 UserDashboard: New supplement notifications detected - refreshing supplement plan');
        refreshPlanData('supplement');
      }

      // 🆕 ENHANCED: Log if user was offline and missed notifications
      const totalNotifications = newNotificationCounts.workout + newNotificationCounts.meal + newNotificationCounts.supplement;
      if (totalNotifications > 0) {
        console.log(`🔔 UserDashboard: User has ${totalNotifications} unread notification(s) - may have been offline when admin updated plans`);
      }

    } catch (err) {
      console.error('❌ UserDashboard: Failed to fetch notifications:', err);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // 🚀 ENHANCED: WebSocket for real-time notifications
  useEffect(() => {
    if (!user) return;

    console.log('🔔 UserDashboard: Setting up WebSocket notification listeners for user:', user.id);
    console.log('🔗 WebSocket connection status:', isConnected);

    // 🆕 ENHANCED: Always check for missed notifications when WebSocket connects
    if (isConnected) {
      console.log('🔄 UserDashboard: WebSocket connected - checking for missed notifications');
      // Small delay to ensure connection is stable
      setTimeout(() => {
        fetchNotifications();
      }, 500);
    }

    // Listen for real-time notification updates
    const handleNewNotification = (notification: any) => {
      console.log('🔔 UserDashboard: Received new notification via WebSocket:', notification);
      console.log('🔔 UserDashboard: Current user ID:', user.id);
      console.log('🔔 UserDashboard: Notification user ID:', notification.userId);

      // Only process notifications for the current user
      if (notification.userId !== user.id) {
        console.log('🔍 UserDashboard: Ignoring notification for different user');
        return;
      }

      // Update notification count directly based on notification type
      if (notification.type === 'plan_update' && notification.planType) {
        const planType = notification.planType as 'workout' | 'meal' | 'supplement';
        if (['workout', 'meal', 'supplement'].includes(planType)) {
          console.log(`📈 UserDashboard: Incrementing ${planType} notification count`);

          // Use functional update to avoid stale closure issues
          setPlanNotifications(prev => {
            console.log(`📊 UserDashboard: Previous counts:`, prev);
            const newCounts = {
              ...prev,
              [planType]: (prev[planType] || 0) + 1
            };
            console.log(`📊 UserDashboard: New notification counts:`, newCounts);
            return newCounts;
          });

          // 🚀 NEW: Invalidate plan cache for smart updates
          console.log(`🔄 UserDashboard: Invalidating ${planType} plan cache due to admin update`);
          invalidatePlan(user.id, planType);

          // Also refresh the plan content since it was updated (fallback)
          console.log(`🔄 UserDashboard: Refreshing ${planType} plan content`);
          refreshPlanData(planType);
        }
      } else {
        console.log('🔍 UserDashboard: Notification does not match plan_update criteria:', {
          type: notification.type,
          planType: notification.planType,
          expectedType: 'plan_update',
          expectedPlanTypes: ['workout', 'meal', 'supplement']
        });
      }
    };

    const handleNotificationCountUpdate = (counts: any) => {
      console.log('🔢 UserDashboard: Received notification count update via WebSocket:', counts);
      console.log('🔢 UserDashboard: Setting notification counts to:', {
        workout: counts.workout || 0,
        meal: counts.meal || 0,
        supplement: counts.supplement || 0
      });

      // 🚀 OPTIMIZATION: Invalidate cache when receiving real-time updates
      invalidateNotificationCache(user.id);

      // Use functional update to ensure we're working with latest state
      setPlanNotifications(prev => {
        console.log(`📊 UserDashboard: Previous counts before update:`, prev);
        const newCounts = {
          workout: counts.workout || 0,
          meal: counts.meal || 0,
          supplement: counts.supplement || 0
        };
        console.log(`📊 UserDashboard: Applied notification count update:`, newCounts);
        return newCounts;
      });
    };

    // Clean up any existing listeners first to prevent duplicates
    console.log('🧹 UserDashboard: Cleaning up any existing listeners before registering new ones');
    offNewNotification();
    offNotificationCountUpdate();

    // Register event listeners
    console.log('🔔 UserDashboard: Registering onNewNotification listener');
    onNewNotification(handleNewNotification);
    console.log('🔔 UserDashboard: Registering onNotificationCountUpdate listener');
    onNotificationCountUpdate(handleNotificationCountUpdate);

    return () => {
      console.log('🧹 UserDashboard: Cleaning up WebSocket notification listeners');
      offNewNotification();
      offNotificationCountUpdate();
    };
  }, [user?.id, isConnected]); // Include isConnected to re-register when connection changes

  // 🚀 REMOVED: Periodic backup polling eliminated - WebSocket + visibility handlers provide complete coverage

  // 🚀 OPTIMIZED: Check for notifications when user returns to tab (with intelligent caching)
  useEffect(() => {
    if (!user) return;

    const handleVisibilityChange = () => {
      if (!document.hidden && isConnected) {
        console.log('👁️ UserDashboard: User returned to tab - checking for missed notifications (cached)');
        // Small delay to ensure any reconnection is complete
        // The fetchNotifications call will now use cache if available
        setTimeout(() => {
          fetchNotifications();
        }, 1000);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user?.id, isConnected]);

  // 🚀 OPTIMIZED: Load dashboard data using batched API call
  useEffect(() => {
    document.title = 'User Dashboard';

    // Use optimized batched API call (with fallback to individual calls)
    if (user) {
      setTimeout(() => {
        loadDashboardData();
        checkSubscriptionExpiry();

        // 🚀 OPTIMIZATION: Preload notification counts to warm the cache
        preloadNotificationCounts(user.id);
      }, 100);
    }
  }, [user]);

  // Check push notification support and subscription status
  useEffect(() => {
    const checkPush = async () => {
      const supported = isPushSupported();
      setPushSupported(supported);
      if (supported) {
        const sub = await getSubscription();
        setPushEnabled(!!sub);
      }
    };
    checkPush();
  }, []);

  // Handle push notification toggle
  const handlePushToggle = async () => {
    try {
      setPushLoading(true);
      if (pushEnabled) {
        await unsubscribeFromPush();
        setPushEnabled(false);
      } else {
        await subscribeToPush();
        setPushEnabled(true);
      }
    } catch (err: any) {
      console.error('Push toggle error:', err);
    } finally {
      setPushLoading(false);
    }
  };

  if (!user) return null;

  const plans = [
    {
      type: 'workout' as PlanType,
      title: 'Workout Plan',
      content: planContents.workout || user.workoutPlan || '',
      icon: Dumbbell,
      color: 'from-blue-500 to-blue-600',
      description: 'Access your personalized workout routine designed to meet your fitness goals',
      notifications: planNotifications.workout
    },
    {
      type: 'meal' as PlanType,
      title: 'Meal Plan',
      content: planContents.meal || user.mealPlan || '',
      icon: Utensils,
      color: 'from-green-500 to-green-600',
      description: 'Review your nutrition plan tailored to support your fitness journey',
      notifications: planNotifications.meal
    },
    {
      type: 'supplement' as PlanType,
      title: 'Supplement Plan',
      content: planContents.supplement || user.supplementPlan || '',
      icon: Pills,
      color: 'from-purple-500 to-purple-600',
      description: 'View recommended supplements to enhance your nutrition and performance',
      notifications: planNotifications.supplement
    },
  ];

  const handleAddMeasurements = async (measurements: UserMeasurements) => {
    try {
      // First, update via API
      await updateUserProgress(user.id, measurements);

      // 🚀 Immediately update local state for instant UI feedback
      const updatedUser = {
        ...user,
        measurements: user.measurements
          ? [...user.measurements, measurements]
          : [measurements]
      };

      // Update the user context immediately for instant UI feedback
      updateUser(updatedUser);

      // Also refresh in background to ensure data consistency
      refreshUserData();

      console.log('✅ Measurements added successfully and UI updated immediately');
    } catch (error) {
      console.error('Failed to update measurements:', error);
      throw error; // Let the ProgressTracker handle the error
    }
  };

  const handleAddPhotos = async (photos: ProgressPhotos) => {
    try {
      // Note: Photos are already saved to database by photoService.uploadProgressPhotos()
      // in ProgressTracker component, so we don't need to call updateUserProgress again

      // 🚀 Immediately update local state for instant UI feedback
      const updatedUser = {
        ...user,
        progressPhotos: user.progressPhotos
          ? [...user.progressPhotos, photos]
          : [photos]
      };

      // Update the user context immediately for instant UI feedback
      updateUser(updatedUser);

      // Also refresh in background to ensure data consistency
      refreshUserData();

      console.log('✅ Progress photos added successfully and UI updated immediately');
    } catch (error) {
      console.error('Failed to update photos:', error);
      throw error; // Let the ProgressTracker handle the error
    }
  };

  const handleViewPlan = async (plan: typeof plans[0]) => {
    setSelectedPlan(plan);

    // Mark notifications as read for this plan type
    if (plan.notifications > 0) {
      try {
        await markNotificationsAsRead(user.id, [plan.type]);

        setPlanNotifications(prev => ({
          ...prev,
          [plan.type]: 0
        }));
      } catch (err) {
        console.error('Failed to mark notifications as read:', err);
      }
    }
  };

  // Calculate total plan notifications
  const totalPlanNotifications = planNotifications.workout + planNotifications.meal + planNotifications.supplement;

  // Debug function to test state updates (can be called from browser console)
  React.useEffect(() => {
    (window as any).debugNotifications = {
      currentCounts: planNotifications,
      forceUpdate: (type: 'workout' | 'meal' | 'supplement', count: number) => {
        console.log(`🧪 Debug: Forcing ${type} notification count to ${count}`);
        setPlanNotifications(prev => ({
          ...prev,
          [type]: count
        }));
      },
      testWebSocket: () => {
        console.log('🧪 Debug: Testing WebSocket connection');
        console.log('🧪 Debug: isConnected:', isConnected);
        console.log('🧪 Debug: Current user:', user?.id);
        console.log('🧪 Debug: Current notification counts:', planNotifications);
      }
    };
  }, [planNotifications, isConnected, user?.id]);

  return (
    <SubscriptionGuard userEmail={user.email}>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
        <Header />

        <main className={`container mx-auto py-4 md:py-8 px-4 sm:px-6 flex-grow ${isMobile ? 'pb-20' : ''}`}>
          <div>
            {/* Welcome Header - Show on desktop or Plans tab on mobile */}
            {(!isMobile || activeMobileTab === 'plans') && (
              <div className="flex items-center mb-6 md:mb-8">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-2 md:p-3 rounded-full">
                  <User className="h-6 w-6 md:h-8 md:w-8 text-white" />
                </div>
                <div className="ml-3 md:ml-4">
                  <h1 className="text-xl md:text-3xl font-bold text-gray-900">
                    Welcome, {user.name}
                  </h1>
                  <p className="text-sm md:text-base text-gray-600 mt-1 hidden md:block">
                    Track your fitness journey and view your personalized plans
                  </p>
                </div>
              </div>
            )}

            {/* Subscription Expiry Warning - Show on all views */}
            {subscriptionStatus &&
              subscriptionStatus.isActive &&
              subscriptionStatus.daysRemaining <= 3 &&
              subscriptionStatus.daysRemaining > 0 &&
              subscriptionStatus.subscriptionStatus !== 'admin' && (
                <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-xl shadow-lg p-4 md:p-6 mb-6 md:mb-8 border border-red-300">
                  <div className="flex items-center">
                    <div className="bg-white/20 p-2 md:p-3 rounded-full mr-3 md:mr-4">
                      <AlertTriangle className="h-5 w-5 md:h-6 md:w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg md:text-xl font-bold text-white mb-1 md:mb-2">
                        ⚠️ Subscription Expiring Soon!
                      </h3>
                      <p className="text-red-100 text-sm md:text-base mb-2 md:mb-3">
                        You have <span className="font-bold text-white">{subscriptionStatus.daysRemaining} day{subscriptionStatus.daysRemaining !== 1 ? 's' : ''}</span> left of your subscription!
                      </p>
                      <div className="flex items-center text-red-100 text-xs md:text-sm">
                        <Clock className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                        <span>
                          Expires on: {subscriptionStatus.subscriptionEndDate && new Date(subscriptionStatus.subscriptionEndDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            {/* ============ MOBILE TAB-BASED VIEW ============ */}
            {isMobile ? (
              <>
                {/* PLANS TAB */}
                {activeMobileTab === 'plans' && (
                  <div className="space-y-3">
                    {/* Push Notifications Toggle */}
                    {pushSupported && (
                      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-blue-600 rounded-lg text-white">
                              {pushEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900 text-sm">Push Notifications</h3>
                              <p className="text-xs text-gray-500">Get notified about plan updates</p>
                            </div>
                          </div>
                          <button
                            onClick={handlePushToggle}
                            disabled={pushLoading}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${pushEnabled ? 'bg-blue-600' : 'bg-gray-200'}`}
                          >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${pushEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Mobile Plan Cards - Compact horizontal layout */}
                    {plans.map((plan) => {
                      const Icon = plan.icon;
                      return (
                        <div
                          key={plan.type}
                          onClick={() => plan.content && handleViewPlan(plan)}
                          className={`bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center justify-between ${plan.content ? 'cursor-pointer hover:shadow-md' : 'opacity-60'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-3 rounded-lg bg-gradient-to-r ${plan.color}`}>
                              <Icon className="h-5 w-5 text-white" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900">{plan.title}</h3>
                              <p className="text-xs text-gray-500">
                                {plan.content ? 'Ready to view' : 'Not assigned yet'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {plan.notifications > 0 && (
                              <NotificationBadge count={plan.notifications} size="sm" />
                            )}
                            <ChevronUp className="h-5 w-5 text-gray-400 rotate-90" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* CHAT TAB */}
                {activeMobileTab === 'chat' && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                    <div className="p-4 border-b border-gray-100">
                      <div className="flex items-center">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-8 h-8 rounded-lg flex items-center justify-center">
                          <MessageCircle className="h-4 w-4 text-white" />
                        </div>
                        <h2 className="ml-3 text-lg font-bold text-gray-900">Coach Messaging</h2>
                      </div>
                    </div>
                    <UserChatInterface currentUser={user} />
                  </div>
                )}

                {/* PROGRESS TAB */}
                {activeMobileTab === 'progress' && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                    <div className="p-4 border-b border-gray-100">
                      <div className="flex items-center">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-8 h-8 rounded-lg flex items-center justify-center">
                          <TrendingUp className="h-4 w-4 text-white" />
                        </div>
                        <h2 className="ml-3 text-lg font-bold text-gray-900">Progress Tracker</h2>
                      </div>
                    </div>
                    <div className="p-4">
                      <ProgressTracker
                        measurements={user.measurements}
                        progressPhotos={user.progressPhotos}
                        onAddMeasurements={handleAddMeasurements}
                        onAddPhotos={handleAddPhotos}
                      />
                    </div>
                  </div>
                )}

                {/* NOTIFICATIONS TAB */}
                {activeMobileTab === 'notifications' && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                    <div className="p-4 border-b border-gray-100">
                      <div className="flex items-center">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-8 h-8 rounded-lg flex items-center justify-center">
                          <Bell className="h-4 w-4 text-white" />
                        </div>
                        <h2 className="ml-3 text-lg font-bold text-gray-900">Notifications</h2>
                      </div>
                    </div>
                    <div className="p-4">
                      {/* Re-use NotificationBell but render its dropdown content inline */}
                      <div className="text-center py-4">
                        <p className="text-gray-600 mb-3">View your notifications</p>
                        <a
                          href="/notifications"
                          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <Bell className="h-4 w-4 mr-2" />
                          View All Notifications
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUBSCRIPTION TAB */}
                {activeMobileTab === 'subscription' && (
                  <UserSubscriptionSection />
                )}
              </>
            ) : (
              /* ============ DESKTOP ACCORDION VIEW (UNCHANGED) ============ */
              <>
                {/* Push Notifications Section */}
                {pushSupported && (
                  <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
                    <div className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-600 rounded-lg text-white">
                            {pushEnabled ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900">Push Notifications</h3>
                            <p className="text-sm text-gray-600">Get notified about plan updates</p>
                          </div>
                        </div>
                        <button
                          onClick={handlePushToggle}
                          disabled={pushLoading}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${pushEnabled ? 'bg-blue-600' : 'bg-gray-200'
                            }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${pushEnabled ? 'translate-x-6' : 'translate-x-1'
                              }`}
                          />
                        </button>
                      </div>
                      {pushLoading && (
                        <p className="text-xs text-blue-600 mt-2 animate-pulse">Updating notification settings...</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Plans Section */}
                <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-10 h-10 rounded-lg flex items-center justify-center">
                          <ClipboardList className="h-5 w-5 text-white" />
                        </div>
                        <h2 className="ml-3 text-2xl font-bold text-gray-900">
                          Fitness Plans
                        </h2>
                      </div>
                      <div className="flex items-center">
                        {!isPlansExpanded ? (
                          <button
                            onClick={() => setIsPlansExpanded(true)}
                            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition flex items-center"
                          >
                            <ClipboardList className="h-4 w-4 mr-2" />
                            View Plans
                            {totalPlanNotifications > 0 && (
                              <NotificationBadge count={totalPlanNotifications} size="sm" className="ml-2" />
                            )}
                          </button>
                        ) : (
                          <button
                            className="p-1 rounded-full hover:bg-gray-100"
                            onClick={() => setIsPlansExpanded(false)}
                          >
                            <ChevronUp size={20} />
                          </button>
                        )}
                      </div>
                    </div>

                    {isPlansExpanded && (
                      <div className="mt-4 md:mt-6">
                        <div className="grid grid-cols-3 md:grid-cols-3 gap-2 md:gap-6">
                          {plans.map((plan) => {
                            const Icon = plan.icon;
                            return (
                              <div
                                key={plan.type}
                                className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow overflow-hidden border border-gray-100"
                              >
                                <div className={`bg-gradient-to-r ${plan.color} h-1 md:h-2`} />
                                <div className="p-2 md:p-6">
                                  <div className="flex items-center justify-between mb-2 md:mb-4">
                                    <div className={`bg-gradient-to-r ${plan.color} w-8 h-8 md:w-14 md:h-14 rounded-lg md:rounded-xl flex items-center justify-center`}>
                                      <Icon className="h-4 w-4 md:h-7 md:w-7 text-white" />
                                    </div>
                                    <div className="hidden md:block">
                                      <NotificationBadge count={plan.notifications} showText={true} />
                                    </div>
                                    <div className="md:hidden">
                                      <NotificationBadge count={plan.notifications} size="sm" />
                                    </div>
                                  </div>
                                  <h2 className="text-xs md:text-2xl font-bold text-gray-900 mb-1 md:mb-2 truncate">
                                    {plan.title}
                                  </h2>
                                  <p className="hidden md:block text-gray-600 mb-5 h-12">
                                    {plan.description}
                                  </p>
                                  <div className="hidden md:block bg-gray-50 px-4 py-3 rounded-lg mb-4">
                                    <p className="text-sm text-gray-500">
                                      {plan.content
                                        ? 'Plan is ready and available for viewing'
                                        : 'No plan has been assigned yet'}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => handleViewPlan(plan)}
                                    disabled={!plan.content}
                                    className={`w-full px-2 md:px-4 py-1.5 md:py-3 text-xs md:text-sm font-medium text-white bg-gradient-to-r ${plan.color} rounded-lg hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center`}
                                  >
                                    View Plan
                                    {plan.notifications > 0 && (
                                      <NotificationBadge count={plan.notifications} size="sm" className="ml-2" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Coach Messaging Section */}
                <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-10 h-10 rounded-lg flex items-center justify-center">
                          <MessageCircle className="h-5 w-5 text-white" />
                        </div>
                        <h2 className="ml-3 text-2xl font-bold text-gray-900">
                          Coach Messaging
                        </h2>
                      </div>
                      <div className="flex items-center">
                        {!isChatExpanded ? (
                          <button
                            onClick={() => setIsChatExpanded(true)}
                            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition flex items-center"
                          >
                            <MessageCircle className="h-4 w-4 mr-2" />
                            Chat with Coach
                          </button>
                        ) : (
                          <button
                            className="p-1 rounded-full hover:bg-gray-100"
                            onClick={() => setIsChatExpanded(false)}
                          >
                            <ChevronUp size={20} />
                          </button>
                        )}
                      </div>
                    </div>

                    {isChatExpanded && (
                      <div className="mt-6">
                        <UserChatInterface currentUser={user} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress Tracker Section */}
                <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-10 h-10 rounded-lg flex items-center justify-center">
                          <TrendingUp className="h-5 w-5 text-white" />
                        </div>
                        <h2 className="ml-3 text-2xl font-bold text-gray-900">
                          Progress Tracker
                        </h2>
                      </div>
                      <div className="flex items-center">
                        {!isProgressExpanded ? (
                          <button
                            onClick={() => setIsProgressExpanded(true)}
                            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition flex items-center"
                          >
                            <TrendingUp className="h-4 w-4 mr-2" />
                            Send Update
                          </button>
                        ) : (
                          <button
                            className="p-1 rounded-full hover:bg-gray-100"
                            onClick={() => setIsProgressExpanded(false)}
                          >
                            <ChevronUp size={20} />
                          </button>
                        )}
                      </div>
                    </div>

                    {isProgressExpanded && (
                      <div className="mt-6">
                        <ProgressTracker
                          measurements={user.measurements}
                          progressPhotos={user.progressPhotos}
                          onAddMeasurements={handleAddMeasurements}
                          onAddPhotos={handleAddPhotos}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Subscription Section */}
                <UserSubscriptionSection />
              </>
            )}
          </div>
        </main>

        {/* Footer - Hidden on mobile */}
        <Footer className="hidden md:block" />

        {/* Mobile Bottom Navigation */}
        {isMobile && (
          <BottomNav
            activeTab={activeMobileTab}
            onTabChange={(tab) => {
              setActiveMobileTab(tab);
              // Clear chat notifications when switching to chat tab
              if (tab === 'chat') {
                setUnreadChatCount(0);
              }
            }}
            planNotifications={totalPlanNotifications}
            chatNotifications={unreadChatCount}
          />
        )}

        {selectedPlan && (
          <PlanModal
            isOpen={true}
            onClose={() => setSelectedPlan(null)}
            title={selectedPlan.title}
            content={selectedPlan.content}
            readOnly={true}
            userId={user.id}
            isAdmin={false}
            planType={selectedPlan.type}
          />
        )}
      </div>
    </SubscriptionGuard>
  );
};


export default UserDashboard;