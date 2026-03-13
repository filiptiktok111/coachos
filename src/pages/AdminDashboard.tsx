import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import AdminBottomNav, { AdminTab } from '../components/AdminBottomNav';
import UserCard from '../components/UserCard';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import { useNotifications } from '../context/NotificationContext';
import { getAllUsers, updateUserPlan, deleteUser, getUsersByGroup } from '../services/authService';
import { countUnreadNotifications, getUserNotifications, markNotificationsAsRead, invalidateNotificationCache } from '../services/notificationService';
import { getChatContacts } from '../services/chatService';
import { AuthUser, NotificationType, PlanType } from '../types';
import { Search, Users, Clipboard, X, UserPlus, MessageCircle, ChevronDown, ChevronUp, Target, TrendingUp, Calendar, DollarSign, MessageSquare, ChevronLeft, ChevronRight, Bot, Crown, User as UserIcon, Bell, BellOff, Filter, Video } from 'lucide-react';
import { isPushSupported, getSubscription, subscribeToPush, unsubscribeFromPush } from '../utils/pushNotificationUtils';
import PlanModal from '../components/PlanModal';
import ExerciseManager from '../components/ExerciseManager';
import ProgressTracker from '../components/ProgressTracker';
import AdminChatInterface from '../components/AdminChatInterface';
import PaymentDetailsModal from '../components/PaymentDetailsModal';
import AddUserModal from '../components/AddUserModal';

import FeedbackList from '../components/FeedbackList';

interface UserNotifications {
  [userId: string]: {
    workout?: number;
    meal?: number;
    supplement?: number;
    profile?: number;
    progress?: number;
    message?: number;  // Unread messages from this client
  };
}

interface AdminNotifications {
  registration?: number;
}

const AdminDashboard: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [allUsers, setAllUsers] = useState<AuthUser[]>([]); // Full dataset
  const [users, setUsers] = useState<AuthUser[]>([]); // Filtered view for display
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<'all' | 'noai' | 'vip' | 'ai'>('all');
  const [selectedPlan, setSelectedPlan] = useState<{
    userId: string;
    type: 'workout' | 'meal' | 'supplement';
    title: string;
    content: string;
  } | null>(null);
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null);
  const [selectedUserGoals, setSelectedUserGoals] = useState<AuthUser | null>(null);
  const [selectedUserPayments, setSelectedUserPayments] = useState<AuthUser | null>(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<UserNotifications>({});
  const [adminNotifications, setAdminNotifications] = useState<AdminNotifications>({});
  const [newUserIds, setNewUserIds] = useState<Set<string>>(new Set());  // Track new user IDs for NEW badge
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [isClientsExpanded, setIsClientsExpanded] = useState(true);
  const [isMessagesExpanded, setIsMessagesExpanded] = useState(false);
  const [selectedChatUser, setSelectedChatUser] = useState<AuthUser | null>(null);  // For opening chat with specific client

  // 📱 Mobile pagination state
  const [currentMobileIndex, setCurrentMobileIndex] = useState(0);

  // 📱 Mobile tab navigation state
  const [activeMobileTab, setActiveMobileTab] = useState<AdminTab>('clients');

  // 💬 Check if there are any new messages from clients
  const [hasNewMessages, setHasNewMessages] = useState(false);

  // 🔔 Push notification state
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);

  // 🔽 Filter dropdown state for mobile
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  // 🚀 ENHANCED: WebSocket for real-time notifications 
  const {
    onAdminNotification,
    offAdminNotification,
    onNewNotification,
    offNewNotification,
    onNotificationCountUpdate,
    offNotificationCountUpdate
  } = useWebSocket();

  // Enhanced state for better user management
  const [showPaymentDetails, setShowPaymentDetails] = useState<AuthUser | null>(null);
  const [showExerciseManager, setShowExerciseManager] = useState(false);

  // Fetch all users from server (only called once or when data changes)
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const usersData = await getAllUsers();
      setAllUsers(usersData); // Store full dataset
      filterUsersByGroup(selectedGroup, usersData); // Apply current filter
    } catch (err: any) {
      console.error('Failed to fetch users:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Client-side filtering function (no API calls)
  const filterUsersByGroup = (group: 'all' | 'noai' | 'vip' | 'ai', usersData?: AuthUser[]) => {
    const dataToFilter = usersData || allUsers;
    let filteredUsers: AuthUser[];

    if (group === 'all') {
      // Show all users with role 'user' (exclude admins)
      filteredUsers = dataToFilter.filter(user => user.role === 'user');
    } else {
      // Filter by specific AI group
      filteredUsers = dataToFilter.filter(user => {
        if (user.role !== 'user') return false;

        // Treat null/undefined aiGroup as 'noai' (for existing users)
        const userGroup = user.aiGroup || 'noai';
        return userGroup === group;
      });
    }

    setUsers(filteredUsers);
    setSelectedGroup(group);
    console.log(`✅ Filtered ${filteredUsers.length} users for group: ${group} (client-side)`);
  };

  // Handle group update for a user
  const handleGroupUpdate = (userId: string, newGroup: 'noai' | 'vip' | 'ai') => {
    // Update both allUsers and filtered users
    const updateUsers = (users: AuthUser[]) =>
      users.map(user =>
        user.id === userId
          ? { ...user, aiGroup: newGroup, aiGroupAssignedAt: new Date().toISOString() }
          : user
      );

    setAllUsers(updateUsers);
    setUsers(updateUsers);
  };

  useEffect(() => {
    document.title = 'Admin Dashboard';

    // 🚀 Use individual API calls since /api/admin/dashboard doesn't exist
    fetchUsers();

    // 🔔 Check push notification support and subscription status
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

  // 📱 Read activeTab from navigation state (for navigation from profile page)
  useEffect(() => {
    const state = location.state as { activeTab?: AdminTab } | null;
    if (state?.activeTab && (state.activeTab === 'clients' || state.activeTab === 'messaging')) {
      setActiveMobileTab(state.activeTab);
      // Clear the state to prevent it from being re-used on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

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

  useEffect(() => {
    if (allUsers.length === 0 || !user) return;

    console.log('🔔 AdminDashboard: Setting up WebSocket notification listeners for admin:', user.id);
    console.log('🔔 AdminDashboard: Users loaded:', allUsers.length, 'users');

    // Listen for admin-specific notifications via WebSocket (when users send feedback)
    const handleAdminNotification = (notification: any) => {
      console.log('👑 AdminDashboard: Received admin notification via WebSocket:', notification);

      // Handle new user registration notifications
      if (notification.type === 'new_user_registration') {
        console.log('🎉 AdminDashboard: Processing new user registration notification:', notification);
        setAdminNotifications(prev => ({
          ...prev,
          registration: (prev.registration || 0) + 1
        }));

        // 🔔 Add to global bell notifications
        const userName = notification.message.match(/^(.+?) is a new client!/)?.[1] || 'New user';
        addNotification({
          type: 'registration',
          message: `${userName} is a new client!`,
          userName,
        });

        // 🏷️ Add new user ID to newUserIds for NEW badge
        if (notification.sourceUserId) {
          setNewUserIds(prev => new Set([...prev, notification.sourceUserId]));
        }

        // Refresh user list to show the new user
        fetchUsers();
      }

      // Handle feedback notifications (ONLY from onAdminNotification)
      if (notification.type === 'feedback_received' && notification.planType) {
        console.log('👑 AdminDashboard: Processing real-time feedback notification:', {
          sourceUserId: notification.sourceUserId,
          planType: notification.planType,
          message: notification.message
        });

        // Use sourceUserId if available, otherwise fall back to name matching
        let mentionedUser = null;

        if (notification.sourceUserId) {
          // NEW: Use sourceUserId for reliable user identification
          mentionedUser = allUsers.find(u => u.id === notification.sourceUserId);
          console.log(`👑 AdminDashboard: Found feedback user via sourceUserId: ${mentionedUser?.name || 'Not found'}`);
        } else {
          // FALLBACK: Find the user mentioned in the notification message (for backward compatibility)
          mentionedUser = allUsers.find(u => notification.message.includes(u.name));
          console.log(`👑 AdminDashboard: Found feedback user via name matching: ${mentionedUser?.name || 'Not found'}`);
        }

        if (mentionedUser) {
          const planType = notification.planType as 'workout' | 'meal' | 'supplement';
          if (['workout', 'meal', 'supplement'].includes(planType)) {
            console.log(`📈 AdminDashboard: Incrementing ${planType} notification count for user ${mentionedUser.name}`);
            setNotifications(prev => {
              const newNotifications = {
                ...prev,
                [mentionedUser.id]: {
                  ...prev[mentionedUser.id],
                  [planType]: (prev[mentionedUser.id]?.[planType] || 0) + 1
                }
              };
              console.log(`📊 AdminDashboard: Updated notifications:`, newNotifications);
              return newNotifications;
            });

            // 🔔 Add to global bell notifications  
            const planName = planType.charAt(0).toUpperCase() + planType.slice(1);
            addNotification({
              type: 'feedback',
              message: `${mentionedUser.name} updated feedback for ${planName} plan`,
              userName: mentionedUser.name,
              planType,
            });
          }
        } else {
          console.warn('⚠️ AdminDashboard: Could not find user for real-time feedback notification:', {
            sourceUserId: notification.sourceUserId,
            message: notification.message
          });
        }
      }
    };

    // 🆕 Listen for general new_notification events (ONLY for progress notifications)
    const handleNewNotification = (notification: any) => {
      console.log('🔔 AdminDashboard: Received new_notification via WebSocket:', notification);

      // Handle ONLY profile update notifications (measurements and photos) - NOT feedback
      if (notification.type === 'profile_update') {
        console.log('🔍 AdminDashboard: Processing profile_update notification:', {
          sourceUserId: notification.sourceUserId,
          planType: notification.planType,
          message: notification.message
        });

        // Use sourceUserId if available, otherwise fall back to name matching
        let mentionedUser = null;

        if (notification.sourceUserId) {
          // NEW: Use sourceUserId for reliable user identification
          mentionedUser = allUsers.find(u => u.id === notification.sourceUserId);
          console.log(`🔍 AdminDashboard: Found user via sourceUserId: ${mentionedUser?.name || 'Not found'}`);
        } else {
          // FALLBACK: Extract user name from the message (for backward compatibility)
          const messageMatch = notification.message.match(/^(.+?) has (?:updated|uploaded)/);
          mentionedUser = messageMatch ? allUsers.find(u => u.name === messageMatch[1]) : null;
          console.log('🔍 AdminDashboard: Message match result:', { messageMatch, mentionedUser: mentionedUser?.name });
        }

        if (mentionedUser) {
          // Check if this is a measurements, photos, or progress feedback notification
          if (notification.planType === 'measurements' || notification.planType === 'photos' || notification.planType === 'progress_feedback') {
            console.log(`📈 AdminDashboard: Incrementing progress notification count for user ${mentionedUser.name} (${notification.planType})`);
            setNotifications(prev => {
              const newNotifications = {
                ...prev,
                [mentionedUser.id]: {
                  ...prev[mentionedUser.id],
                  progress: (prev[mentionedUser.id].progress || 0) + 1
                }
              };
              console.log(`📊 AdminDashboard: Updated progress notifications:`, newNotifications);
              return newNotifications;
            });

            // 🔔 Add to global bell notifications
            const progressType = notification.planType === 'measurements'
              ? 'measurements'
              : notification.planType === 'photos'
                ? 'progress photos'
                : 'progress feedback';
            addNotification({
              type: 'progress',
              message: `${mentionedUser.name} updated ${progressType}`,
              userName: mentionedUser.name,
              planType: notification.planType,
            });
          } else if (notification.planType === 'profile') {
            console.log(`📈 AdminDashboard: Incrementing profile notification count for user ${mentionedUser.name}`);
            setNotifications(prev => {
              const newNotifications = {
                ...prev,
                [mentionedUser.id]: {
                  ...prev[mentionedUser.id],
                  profile: (prev[mentionedUser.id].profile || 0) + 1
                }
              };
              console.log(`📊 AdminDashboard: Updated profile notifications:`, newNotifications);
              return newNotifications;
            });

            // 🔔 Add to global bell notifications
            addNotification({
              type: 'profile',
              message: `${mentionedUser.name} updated profile`,
              userName: mentionedUser.name,
              planType: 'profile',
            });
          }
        } else {
          console.warn('⚠️ AdminDashboard: Could not find user for progress notification:', {
            sourceUserId: notification.sourceUserId,
            message: notification.message
          });
        }
      }
    };

    // Register event listeners
    console.log('🔔 AdminDashboard: Registering onAdminNotification listener');
    onAdminNotification(handleAdminNotification);

    console.log('🔔 AdminDashboard: Registering onNewNotification listener for progress notifications');
    onNewNotification(handleNewNotification);

    return () => {
      console.log('🧹 AdminDashboard: Cleaning up WebSocket notification listeners');
      offAdminNotification();
      offNewNotification();
    };
  }, [allUsers, user]);

  // Function to fetch unread notifications for all users
  const fetchNotifications = async () => {
    if (!user) return;

    try {
      setLoadingNotifications(true);

      // Get notifications for the admin
      const adminNotifs = await countUnreadNotifications(user.id);
      console.log('Admin notifications:', adminNotifs);

      // Create a mapping of user IDs to their notifications
      const userNotifications: UserNotifications = {};

      // Initialize admin notifications - don't set registration to 0
      const adminNotificationsCounts: AdminNotifications = {};

      // Track new user IDs for NEW badge
      const newUserIdsSet: Set<string> = new Set();

      // For each user, initialize their notification object
      for (const u of allUsers) {
        if (u.role === 'user') {
          userNotifications[u.id] = {
            workout: 0,
            meal: 0,
            supplement: 0,
            profile: 0,
            progress: 0
          };
        }
      }

      // Always get complete notifications regardless of count
      const allNotifications = await getUserNotifications(user.id);
      console.log('All admin notifications:', allNotifications);

      // Process each notification and map to the correct user by name
      // Only count those that are UNREAD
      const unreadNotifications = allNotifications.filter(n => !n.read);
      console.log('Unread admin notifications:', unreadNotifications);

      unreadNotifications.forEach(notification => {
        console.log('Processing notification:', notification);

        // Handle new user registration notifications
        if (notification.type === 'new_user_registration') {
          console.log('Found new user registration notification:', notification);
          adminNotificationsCounts.registration = (adminNotificationsCounts.registration || 0) + 1;

          // Track the new user ID for NEW badge
          if (notification.sourceUserId) {
            newUserIdsSet.add(notification.sourceUserId);
          } else {
            // Try to find user by name match from message
            const userName = notification.message.match(/^(.+?) is a new client!/)?.[1];
            if (userName) {
              const matchedUser = allUsers.find(u => u.name === userName);
              if (matchedUser) {
                newUserIdsSet.add(matchedUser.id);
              }
            }
          }
        }

        // Handle feedback notifications
        if (notification.type === 'feedback_received' && notification.planType) {
          console.log('Processing feedback notification:', {
            sourceUserId: notification.sourceUserId,
            planType: notification.planType,
            message: notification.message
          });

          // Use sourceUserId if available, otherwise fall back to name matching
          let matchedUser = null;

          if (notification.sourceUserId) {
            // NEW: Use sourceUserId for reliable user identification
            matchedUser = allUsers.find(u => u.id === notification.sourceUserId);
            console.log(`Found feedback from user via sourceUserId: ${matchedUser?.name || 'Not found'}`);
          } else {
            // FALLBACK: Extract user name from the message (for backward compatibility)
            const messageMatch = notification.message.match(/^(.+?) left feedback/);
            if (messageMatch && messageMatch[1]) {
              const userName = messageMatch[1];
              console.log(`Found feedback from user via name matching: ${userName}`);
              matchedUser = allUsers.find(u => u.name === userName);
            }
          }

          if (matchedUser && notification.planType) {
            // Update the notification count for this user's planType
            const planType = notification.planType as PlanType;
            if (!userNotifications[matchedUser.id]) {
              userNotifications[matchedUser.id] = {
                workout: 0,
                meal: 0,
                supplement: 0,
                profile: 0,
                progress: 0
              };
            }

            if (planType === 'workout' || planType === 'meal' || planType === 'supplement') {
              userNotifications[matchedUser.id][planType] =
                (userNotifications[matchedUser.id][planType] || 0) + 1;
              console.log(`✅ Updated ${planType} notification count for user ${matchedUser.name} to ${userNotifications[matchedUser.id][planType]}`);
            }
          } else {
            console.warn('⚠️ Could not find user for feedback notification:', {
              sourceUserId: notification.sourceUserId,
              message: notification.message
            });
          }
        }

        // Handle profile update notifications
        if (notification.type === 'profile_update') {
          console.log('Processing profile update notification:', {
            sourceUserId: notification.sourceUserId,
            planType: notification.planType,
            message: notification.message
          });

          // Use sourceUserId if available, otherwise fall back to name matching
          let matchedUser = null;

          if (notification.sourceUserId) {
            // NEW: Use sourceUserId for reliable user identification
            matchedUser = allUsers.find(u => u.id === notification.sourceUserId);
            console.log(`Found profile update from user via sourceUserId: ${matchedUser?.name || 'Not found'}`);
          } else {
            // FALLBACK: Extract user name from the message (for backward compatibility)
            const messageMatch = notification.message.match(/^(.+?) has (?:updated|uploaded)/);
            if (messageMatch && messageMatch[1]) {
              const userName = messageMatch[1];
              console.log(`Found profile update from user via name matching: ${userName}`);
              matchedUser = allUsers.find(u => u.name === userName);
            }
          }

          if (matchedUser) {
            // Initialize if needed
            if (!userNotifications[matchedUser.id]) {
              userNotifications[matchedUser.id] = {
                workout: 0,
                meal: 0,
                supplement: 0,
                profile: 0,
                progress: 0
              };
            }

            // Check notification type and increment appropriate counter
            if (notification.planType === 'measurements' || notification.planType === 'photos' || notification.planType === 'progress_feedback') {
              // Progress-related notifications (measurements, photos, and progress feedback)
              userNotifications[matchedUser.id].progress =
                (userNotifications[matchedUser.id].progress || 0) + 1;
              console.log(`✅ Updated progress notification count for ${matchedUser.name} to ${userNotifications[matchedUser.id].progress}`);
            } else if (notification.planType === 'profile') {
              // Profile-related notifications (fitness goals, etc.)
              userNotifications[matchedUser.id].profile =
                (userNotifications[matchedUser.id].profile || 0) + 1;
              console.log(`✅ Updated profile notification count for ${matchedUser.name} to ${userNotifications[matchedUser.id].profile}`);
            }
          } else {
            console.warn('⚠️ Could not find user for profile update notification:', {
              sourceUserId: notification.sourceUserId,
              message: notification.message
            });
          }
        }
      });

      console.log('Final user notifications mapping:', userNotifications);

      // 💬 Fetch unread message counts per client from chat contacts
      try {
        const chatContacts = await getChatContacts();
        console.log('📬 Chat contacts for message counts:', chatContacts.length);

        let hasAnyUnread = false;
        // Map unread message counts to user notifications
        chatContacts.forEach(contact => {
          if (contact.unreadCount && contact.unreadCount > 0) {
            hasAnyUnread = true;
            const userId = contact._id;
            if (!userNotifications[userId]) {
              userNotifications[userId] = {
                workout: 0,
                meal: 0,
                supplement: 0,
                profile: 0,
                progress: 0,
                message: 0
              };
            }
            userNotifications[userId].message = contact.unreadCount;
            console.log(`💬 ${contact.name} has ${contact.unreadCount} unread messages`);
          }
        });
        // Set hasNewMessages if any client has unread messages
        setHasNewMessages(hasAnyUnread);
      } catch (chatErr) {
        console.error('Failed to fetch chat contacts for message counts:', chatErr);
      }

      // Set notifications state
      setNotifications(userNotifications);
      setAdminNotifications(adminNotificationsCounts);
      setNewUserIds(newUserIdsSet);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    if (allUsers.length > 0 && user) {
      fetchNotifications();
    }
  }, [allUsers, user]);

  const handlePlanUpdate = async (content: string) => {
    if (!selectedPlan) return;

    try {
      console.log('Admin attempting to update plan:', {
        userId: selectedPlan.userId,
        planType: selectedPlan.type,
        contentLength: content.length
      });

      await updateUserPlan({
        userId: selectedPlan.userId,
        planType: selectedPlan.type,
        planContent: content,
      });

      console.log('Plan update successful, refreshing user data...');

      // Refresh the full dataset and reapply current filter
      const fetchUpdatedUsers = async () => {
        try {
          const updatedUsers = await getAllUsers();
          setAllUsers(updatedUsers);
          filterUsersByGroup(selectedGroup, updatedUsers);
          console.log('User data refreshed successfully');
        } catch (error) {
          console.error('Error fetching updated users:', error);
          alert('Plan was updated but failed to refresh user list. Please refresh the page.');
        }
      };

      fetchUpdatedUsers();

      // Show success message
      alert(`${selectedPlan.type.charAt(0).toUpperCase() + selectedPlan.type.slice(1)} plan updated successfully!`);

    } catch (error: any) {
      console.error('Failed to update plan:', error);

      // Show detailed error message to admin
      const errorMessage = error.message || 'Unknown error occurred';
      alert(`Failed to update plan: ${errorMessage}`);

      // Additional debugging info
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        selectedPlan
      });
    }
  };

  const handlePlanClick = async (userId: string, type: 'workout' | 'meal' | 'supplement', title: string) => {
    const selectedClientUser = users.find(u => u.id === userId);
    if (!selectedClientUser) return;

    const planKey = `${type}Plan` as keyof AuthUser;
    setSelectedPlan({
      userId,
      type,
      title,
      content: (selectedClientUser[planKey] as string) || '',
    });

    // Mark notifications as read for this plan
    if (notifications[userId]?.[type] && notifications[userId][type]! > 0) {
      try {
        // Get admin's notifications
        const adminNotifications = await getUserNotifications(user!.id);

        // Find notifications related to this specific user and plan type
        const notificationsToMark = adminNotifications
          .filter(n =>
            !n.read &&
            n.type === 'feedback_received' &&
            n.planType === type &&
            n.message.includes(selectedClientUser.name)
          )
          .map(n => n._id);

        if (notificationsToMark.length > 0) {
          // Mark the admin's notifications as read - important to use admin's ID here (user.id)
          console.log('Marking notifications as read:', notificationsToMark);
          await markNotificationsAsRead(user!.id, notificationsToMark);

          // Update notifications state in UI
          setNotifications(prev => ({
            ...prev,
            [userId]: {
              ...prev[userId],
              [type]: 0
            }
          }));

          // Force refresh notifications
          fetchNotifications();
        }
      } catch (err) {
        console.error('Failed to mark notifications as read:', err);
      }
    }
  };

  // Filter users: only include 'user' role (clients) and match search term
  const filteredUsers = users.filter((u: AuthUser) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      u.role === 'user' &&
      (u.name.toLowerCase().includes(searchLower) ||
        u.email.toLowerCase().includes(searchLower))
    );
  });

  // 📱 Mobile pagination logic - show single user on mobile, all on desktop
  const [isMobileView, setIsMobileView] = useState(false);

  // Check if we're in mobile view
  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const usersToShow = isMobileView ? [filteredUsers[currentMobileIndex]].filter(Boolean) : filteredUsers;

  // Mobile navigation functions
  const goToPreviousUser = () => {
    setCurrentMobileIndex(prev => prev > 0 ? prev - 1 : filteredUsers.length - 1);
  };

  const goToNextUser = () => {
    setCurrentMobileIndex(prev => prev < filteredUsers.length - 1 ? prev + 1 : 0);
  };

  // Reset mobile index when search changes or when switching to mobile view
  React.useEffect(() => {
    setCurrentMobileIndex(0);
  }, [searchTerm]);

  // Ensure mobile index is within bounds when filteredUsers changes
  React.useEffect(() => {
    if (currentMobileIndex >= filteredUsers.length && filteredUsers.length > 0) {
      setCurrentMobileIndex(0);
    }
  }, [filteredUsers.length, currentMobileIndex]);

  // Count clients (excluding admins)
  const clientCount = users.filter((u: AuthUser) => u.role === 'user').length;

  // Count users with active plans (only clients)
  const usersWithPlans = users.filter((u: AuthUser) =>
    u.role === 'user' && (u.workoutPlan || u.mealPlan || u.supplementPlan)
  ).length;

  // Calculate plan completion percentage (for clients only)
  const clientsCount = users.filter((u: AuthUser) => u.role === 'user').length;
  const planCompletionRate = clientsCount > 0
    ? Math.round((usersWithPlans / clientsCount) * 100)
    : 0;

  // Function to handle viewing user goals and mark notifications as read
  const handleViewUserGoals = async (client: AuthUser) => {
    // 🔄 Always open the modal first with current data, then try to refresh
    setSelectedUserGoals(client);

    // Try to fetch fresh data in the background
    try {
      console.log(`Fetching fresh data for user ${client.name} in background...`);
      const freshUsers = await getAllUsers();
      const freshUser = freshUsers.find(u => u.id === client.id);

      if (freshUser) {
        // Update both the full dataset and filtered view
        setAllUsers(freshUsers);
        filterUsersByGroup(selectedGroup, freshUsers);
        // Update the selected user with fresh data
        setSelectedUserGoals(freshUser);
        console.log(`Fresh data loaded for ${freshUser.name} - Goals updated: ${freshUser.fitnessGoals ? 'Yes' : 'No'}`);
      }
    } catch (error) {
      console.error('Error fetching fresh user data (using cached data):', error);
      // Modal is already open with cached data, so this is fine
    }

    // Mark profile notifications as read if there are any
    if (notifications[client.id]?.profile && notifications[client.id].profile! > 0) {
      try {
        console.log(`Marking profile notifications as read for ${client.name}`);
        // Get admin's notifications
        const adminNotifications = await getUserNotifications(user!.id);

        // Find unread profile notifications for this user, regardless of specific field mentioned
        const unreadProfileNotifications = adminNotifications.filter(
          n => !n.read &&
            n.type === 'profile_update' &&
            n.planType === 'profile' &&
            n.message.includes(client.name)
        );

        console.log('Found profile notifications to mark as read:', unreadProfileNotifications);

        // Mark these notifications as read
        if (unreadProfileNotifications.length > 0) {
          const notificationIds = unreadProfileNotifications.map(n => n._id);
          await markNotificationsAsRead(user!.id, notificationIds);

          // Update local notification count
          setNotifications(prev => ({
            ...prev,
            [client.id]: {
              ...prev[client.id],
              profile: 0
            }
          }));

          // Refresh notifications
          fetchNotifications();
        }
      } catch (err) {
        console.error('Failed to mark profile notifications as read:', err);
      }
    }
  };

  // Function to handle viewing user progress and mark notifications as read
  const handleViewUserProgress = async (client: AuthUser) => {
    // 🔄 Always open the modal first with current data, then try to refresh
    setSelectedUser(client);

    // Try to fetch fresh data in the background
    try {
      console.log(`Fetching fresh data for user ${client.name} in background...`);
      const freshUsers = await getAllUsers();
      const freshUser = freshUsers.find(u => u.id === client.id);

      if (freshUser) {
        // Update both the full dataset and filtered view
        setAllUsers(freshUsers);
        filterUsersByGroup(selectedGroup, freshUsers);
        // Update the selected user with fresh data
        setSelectedUser(freshUser);
        console.log(`Fresh data loaded for ${freshUser.name} - Measurements: ${freshUser.measurements?.length || 0}, Photos: ${freshUser.progressPhotos?.length || 0}`);
      }
    } catch (error) {
      console.error('Error fetching fresh user data (using cached data):', error);
      // Modal is already open with cached data, so this is fine
    }

    // Mark progress notifications as read if there are any
    if (notifications[client.id]?.progress && notifications[client.id].progress! > 0) {
      try {
        console.log(`Marking progress notifications as read for ${client.name}`);
        // Get admin's notifications
        const adminNotifications = await getUserNotifications(user!.id);

        // Find unread progress notifications for this user (measurements, photos, and progress feedback)
        const unreadProgressNotifications = adminNotifications.filter(
          n => !n.read &&
            n.type === 'profile_update' &&
            (n.planType === 'measurements' || n.planType === 'photos' || n.planType === 'progress_feedback') &&
            n.message.includes(client.name)
        );

        console.log('Found progress notifications to mark as read:', unreadProgressNotifications);

        // Mark these notifications as read
        if (unreadProgressNotifications.length > 0) {
          const notificationIds = unreadProgressNotifications.map(n => n._id);
          await markNotificationsAsRead(user!.id, notificationIds);

          // Update local notification count
          setNotifications(prev => ({
            ...prev,
            [client.id]: {
              ...prev[client.id],
              progress: 0
            }
          }));

          // Refresh notifications
          fetchNotifications();
        }
      } catch (err) {
        console.error('Failed to mark progress notifications as read:', err);
      }
    }
  };

  // Function to handle viewing user payments
  const handleViewUserPayments = (client: AuthUser) => {
    setSelectedUserPayments(client);
  };

  // 💬 Function to handle opening chat with a specific client
  const handleMessageUser = async (client: AuthUser) => {
    console.log('💬 Opening chat with client:', client.name);

    // Set the selected chat user for AdminChatInterface
    setSelectedChatUser(client);

    // 📱 On mobile, switch to messaging tab
    if (isMobileView) {
      setActiveMobileTab('messaging');
    }

    // Expand the messages section
    setIsMessagesExpanded(true);

    // Clear NEW badge for this user
    if (newUserIds.has(client.id)) {
      setNewUserIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(client.id);
        return newSet;
      });

      // Mark registration notification for this user as read
      try {
        const adminNotificationsList = await getUserNotifications(user.id);
        const unreadRegNotifications = adminNotificationsList.filter(
          n => !n.read && n.type === 'new_user_registration' && n.sourceUserId === client.id
        );

        if (unreadRegNotifications.length > 0) {
          const notificationIds = unreadRegNotifications.map(n => n._id);
          await markNotificationsAsRead(user.id, notificationIds);

          // Update admin notification count
          setAdminNotifications(prev => ({
            ...prev,
            registration: Math.max(0, (prev.registration || 0) - unreadRegNotifications.length)
          }));

          console.log(`✅ Marked ${notificationIds.length} registration notifications as read for ${client.name}`);
        }
      } catch (err) {
        console.error('Failed to mark registration notifications as read:', err);
      }
    }

    // Scroll to messages section
    setTimeout(() => {
      document.getElementById('messages-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Function to mark registration notifications as read
  const markRegistrationNotificationsAsRead = async () => {
    if (!user || !adminNotifications.registration || adminNotifications.registration === 0) return;

    try {
      console.log('Marking registration notifications as read');

      // Get admin's notifications
      const adminNotificationsList = await getUserNotifications(user.id);

      // Find unread registration notifications
      const unreadRegistrationNotifications = adminNotificationsList.filter(
        n => !n.read && n.type === 'new_user_registration'
      );

      if (unreadRegistrationNotifications.length > 0) {
        const notificationIds = unreadRegistrationNotifications.map(n => n._id);
        await markNotificationsAsRead(user.id, notificationIds);

        // Update local admin notification count
        setAdminNotifications(prev => ({
          ...prev,
          registration: 0
        }));

        console.log(`Marked ${notificationIds.length} registration notifications as read`);
      }
    } catch (err) {
      console.error('Failed to mark registration notifications as read:', err);
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
          <span className="block sm:inline">{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
      <Header />

      <main className="container mx-auto py-4 md:py-8 px-4 sm:px-6 flex-grow">
        <div>
          {/* Welcome Header with Push Notifications - Hide on mobile when messaging tab is active */}
          {(!isMobileView || activeMobileTab === 'clients') && (
            <div className="flex items-center justify-between mb-3 md:mb-6">
              <div className="flex items-center">
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-2 md:p-3 rounded-full">
                  <Users className="h-6 w-6 md:h-8 md:w-8 text-white" />
                </div>
                <div className="ml-3 md:ml-4">
                  <h1 className="text-xl md:text-3xl font-bold text-gray-900">
                    Welcome, Admin
                  </h1>
                  <p className="text-sm md:text-base text-gray-600 mt-1 hidden md:block">
                    Manage your clients and their fitness plans
                  </p>
                </div>
              </div>

              {/* Push Notifications Toggle - Inline with Welcome */}
              {pushSupported && (
                <div className="flex items-center gap-2 md:gap-3 bg-white rounded-lg shadow-sm border border-gray-100 px-3 py-2 md:px-4 md:py-2.5">
                  <div className="p-1.5 md:p-2 bg-indigo-600 rounded-lg text-white">
                    {pushEnabled ? <Bell className="h-4 w-4 md:h-5 md:w-5" /> : <BellOff className="h-4 w-4 md:h-5 md:w-5" />}
                  </div>
                  <div className="hidden md:block">
                    <h3 className="text-sm font-bold text-gray-900">Push Notifications</h3>
                    <p className="text-xs text-gray-500">Client updates</p>
                  </div>
                  <button
                    onClick={handlePushToggle}
                    disabled={pushLoading}
                    className={`relative inline-flex h-5 w-9 md:h-6 md:w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${pushEnabled ? 'bg-indigo-600' : 'bg-gray-200'
                      }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 md:h-4 md:w-4 transform rounded-full bg-white transition-transform ${pushEnabled ? 'translate-x-5 md:translate-x-6' : 'translate-x-1'
                        }`}
                    />
                  </button>
                  {pushLoading && (
                    <span className="text-xs text-indigo-600 animate-pulse">...</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Clients Section - Hidden on mobile when messaging tab is active */}
          <div className={`bg-white overflow-hidden shadow-md rounded-xl border border-gray-100 mb-8 ${isMobileView && activeMobileTab === 'messaging' ? 'hidden' : ''} ${isMobileView ? 'flex flex-col h-[calc(100vh-200px)]' : ''}`}>
            {/* Sticky header on mobile */}
            <div className={`p-4 md:p-6 ${isMobileView ? 'sticky top-0 bg-white z-10 border-b border-gray-100 flex-shrink-0' : ''}`}>
              <div>
                {/* Header Section - Compact: Title + Badge + Add + Filter + Search in ONE row */}
                <div className="flex items-center justify-between">
                  {/* Left side: Title + Badge + Controls */}
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {/* Clickable title area */}
                    <div
                      className="flex items-center cursor-pointer"
                      onClick={() => {
                        setIsClientsExpanded(!isClientsExpanded);
                        if (!isClientsExpanded && adminNotifications.registration && adminNotifications.registration > 0) {
                          markRegistrationNotificationsAsRead();
                        }
                      }}
                    >
                      <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center">
                        <Clipboard className="h-4 w-4 md:h-5 md:w-5 text-white" />
                      </div>
                      <h3 className="ml-2 text-lg md:text-xl font-bold text-gray-900">
                        Clients
                      </h3>
                      {/* Total clients badge */}
                      <div className="ml-1.5 bg-blue-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[18px] h-5 flex items-center justify-center">
                        {clientCount}
                      </div>
                      {/* New registration notification badge */}
                      {(adminNotifications.registration ?? 0) > 0 && (
                        <div className="ml-1 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[18px] h-5 flex items-center justify-center">
                          +{adminNotifications.registration}
                        </div>
                      )}
                    </div>

                    {/* Inline Controls: Add + Filter + Search */}
                    {isClientsExpanded && (
                      <div className="flex items-center gap-1.5 md:gap-2 ml-2 flex-1 min-w-0">
                        {/* Add button - icon only */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAddUserModal(true);
                          }}
                          className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex-shrink-0"
                          title="Add Client"
                        >
                          <UserPlus className="h-4 w-4" />
                        </button>

                        {/* Manage Videos button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowExerciseManager(true);
                          }}
                          className="p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex-shrink-0"
                          title="Manage Exercise Videos"
                        >
                          <Video className="h-4 w-4" />
                        </button>

                        {/* Filter button - icon only with dropdown */}
                        <div className="relative flex-shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowFilterDropdown(!showFilterDropdown);
                            }}
                            className={`p-2 rounded-lg transition-colors ${selectedGroup !== 'all'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            title="Filter"
                          >
                            <Filter className="h-4 w-4" />
                          </button>

                          {/* Filter Dropdown Menu */}
                          {showFilterDropdown && (
                            <div className="absolute top-full left-0 mt-1 w-28 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                              <button
                                onClick={() => { filterUsersByGroup('all'); setShowFilterDropdown(false); }}
                                className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 rounded-t-lg ${selectedGroup === 'all' ? 'bg-blue-50 text-blue-700' : ''}`}
                              >
                                <Users className="h-3 w-3" /> All
                              </button>
                              <button
                                onClick={() => { filterUsersByGroup('noai'); setShowFilterDropdown(false); }}
                                className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 ${selectedGroup === 'noai' ? 'bg-gray-100 text-gray-800' : ''}`}
                              >
                                <UserIcon className="h-3 w-3" /> No AI
                              </button>
                              <button
                                onClick={() => { filterUsersByGroup('vip'); setShowFilterDropdown(false); }}
                                className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 ${selectedGroup === 'vip' ? 'bg-yellow-50 text-yellow-700' : ''}`}
                              >
                                <Crown className="h-3 w-3" /> VIP
                              </button>
                              <button
                                onClick={() => { filterUsersByGroup('ai'); setShowFilterDropdown(false); }}
                                className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 rounded-b-lg ${selectedGroup === 'ai' ? 'bg-blue-50 text-blue-700' : ''}`}
                              >
                                <Bot className="h-3 w-3" /> AI
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Search input - flexible width */}
                        <div className="relative flex-1 min-w-0 max-w-[200px] md:max-w-xs">
                          <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                            <Search className="h-4 w-4 text-gray-400" />
                          </div>
                          <input
                            type="text"
                            className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-8 py-1.5 text-sm border-gray-300 rounded-lg"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>

                      </div>
                    )}
                  </div>

                  {/* Right side: Expand/Collapse button */}
                  <button
                    className="p-1 rounded-full hover:bg-gray-100 flex-shrink-0 ml-2"
                    onClick={() => {
                      setIsClientsExpanded(!isClientsExpanded);
                      if (!isClientsExpanded && adminNotifications.registration && adminNotifications.registration > 0) {
                        markRegistrationNotificationsAsRead();
                      }
                    }}
                  >
                    {isClientsExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable cards area on mobile, regular on desktop */}
            {isClientsExpanded && (
              <div className={`${isMobileView ? 'overflow-y-auto flex-1 px-4 pb-4' : 'px-6 pb-6'}`}>
                <div className={`${isMobileView ? '' : 'mt-6'}`}>
                  {filteredUsers.length === 0 ? (
                    <div className="bg-gray-50 rounded-xl text-center py-12">
                      <p className="text-gray-500">No clients found matching your search criteria.</p>
                    </div>
                  ) : (
                    <>
                      {/* 📱 Mobile: Vertical Stack (no horizontal scroll) */}
                      {isMobileView ? (
                        <div className="space-y-4">
                          {filteredUsers.map((client) => (
                            <UserCard
                              key={client.id}
                              user={client}
                              onPlanClick={(type, title) => handlePlanClick(client.id, type, title)}
                              onViewProgress={() => handleViewUserProgress(client)}
                              onViewGoals={() => handleViewUserGoals(client)}
                              onViewPayments={() => handleViewUserPayments(client)}
                              onGroupUpdate={handleGroupUpdate}
                              isAdmin={true}
                              onDelete={async () => {
                                try {
                                  await deleteUser(client.id);
                                  const updatedAllUsers = allUsers.filter(u => u.id !== client.id);
                                  setAllUsers(updatedAllUsers);
                                  filterUsersByGroup(selectedGroup, updatedAllUsers);
                                } catch (error) {
                                  console.error('Failed to delete user:', error);
                                  alert('Failed to delete user. Please try again.');
                                }
                              }}
                              notifications={notifications[client.id]}
                              isNew={newUserIds.has(client.id)}
                              onMessage={() => handleMessageUser(client)}
                            />
                          ))}
                        </div>
                      ) : (
                        /* 🖥️ Desktop: Grid Layout */
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                          {usersToShow.map((client) => (
                            <UserCard
                              key={client.id}
                              user={client}
                              onPlanClick={(type, title) => handlePlanClick(client.id, type, title)}
                              onViewProgress={() => handleViewUserProgress(client)}
                              onViewGoals={() => handleViewUserGoals(client)}
                              onViewPayments={() => handleViewUserPayments(client)}
                              onGroupUpdate={handleGroupUpdate}
                              isAdmin={true}
                              onDelete={async () => {
                                try {
                                  await deleteUser(client.id);
                                  const updatedAllUsers = allUsers.filter(u => u.id !== client.id);
                                  setAllUsers(updatedAllUsers);
                                  filterUsersByGroup(selectedGroup, updatedAllUsers);
                                  if (currentMobileIndex >= filteredUsers.length - 1) {
                                    setCurrentMobileIndex(Math.max(0, filteredUsers.length - 2));
                                  }
                                } catch (error) {
                                  console.error('Failed to delete user:', error);
                                  alert('Failed to delete user. Please try again.');
                                }
                              }}
                              notifications={notifications[client.id]}
                              isNew={newUserIds.has(client.id)}
                              onMessage={() => handleMessageUser(client)}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Messages Section - Hidden on mobile when clients tab is active */}
          <div id="messages-section" className={`bg-white overflow-hidden shadow-md rounded-xl border border-gray-100 mb-8 ${isMobileView && activeMobileTab === 'clients' ? 'hidden' : ''}`}>
            <div className={`${isMobileView ? 'p-2' : 'p-6'}`}>
              {/* Header - Hide on mobile for more space */}
              {!isMobileView && (
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setIsMessagesExpanded(!isMessagesExpanded)}
                >
                  <div className="flex items-center">
                    <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 w-10 h-10 rounded-lg flex items-center justify-center">
                      <MessageCircle className="h-5 w-5 text-white" />
                    </div>
                    <h3 className="ml-3 text-xl font-bold text-gray-900">
                      Client Messages
                    </h3>
                  </div>
                  <button className="p-1 rounded-full hover:bg-gray-100">
                    {isMessagesExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </button>
                </div>
              )}

              {/* On mobile, always show chat. On desktop, respect expand/collapse */}
              {(isMobileView || isMessagesExpanded) && (
                <div className={`${isMobileView ? '' : 'mt-6'}`}>
                  <AdminChatInterface currentUser={user} initialSelectedUser={selectedChatUser} />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {selectedPlan && (
        <PlanModal
          isOpen={true}
          onClose={() => setSelectedPlan(null)}
          title={selectedPlan.title}
          content={selectedPlan.content}
          onSave={handlePlanUpdate}
          userId={selectedPlan.userId}
          isAdmin={true}
          planType={selectedPlan.type}
        />
      )}

      {selectedUser && (
        <div
          className="fixed inset-0 bg-black bg-opacity-60 z-50 overflow-y-auto"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedUser(null); }}
          ref={(el) => { if (el) document.body.style.overflow = 'hidden'; return undefined; }}
        >
          <div className="min-h-full flex items-center justify-center p-2 sm:p-4">
            <div className="bg-white rounded-xl w-full max-w-4xl max-h-[95vh] sm:max-h-[85vh] flex flex-col shadow-xl">
              <div className="flex justify-between items-center p-3 sm:p-6 border-b border-gray-200 flex-shrink-0">
                <div className="flex items-center min-w-0">
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-600 w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Users className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                  </div>
                  <h2 className="ml-2 sm:ml-3 text-base sm:text-xl font-bold text-gray-900 truncate">
                    Progress Tracking - {selectedUser.name}
                  </h2>
                </div>
                <button
                  onClick={() => { setSelectedUser(null); document.body.style.overflow = ''; }}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100 flex-shrink-0 ml-2"
                >
                  <X className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-6 min-h-0" style={{ WebkitOverflowScrolling: 'touch' }}>
                <ProgressTracker
                  measurements={selectedUser.measurements}
                  progressPhotos={selectedUser.progressPhotos}
                  onAddMeasurements={() => { }}
                  onAddPhotos={() => { }}
                  readOnly
                  userId={selectedUser.id}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedUserGoals && (
        <div
          className="fixed inset-0 bg-black bg-opacity-60 z-50 overflow-y-auto"
          onClick={(e) => { if (e.target === e.currentTarget) { setSelectedUserGoals(null); document.body.style.overflow = ''; } }}
          ref={(el) => { if (el) document.body.style.overflow = 'hidden'; return undefined; }}
        >
          <div className="min-h-full flex items-center justify-center p-2 sm:p-4">
            <div className="bg-white rounded-xl w-full max-w-3xl max-h-[80vh] sm:max-h-[85vh] flex flex-col shadow-xl">
              <div className="flex justify-between items-center p-3 sm:p-6 border-b border-gray-200 flex-shrink-0">
                <div className="flex items-center min-w-0">
                  <div className="bg-gradient-to-r from-orange-500 to-orange-600 w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Target className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                  </div>
                  <h2 className="ml-2 sm:ml-3 text-base sm:text-xl font-bold text-gray-900 truncate">
                    Client Goals - {selectedUserGoals.name}
                  </h2>
                </div>
                <button
                  onClick={() => { setSelectedUserGoals(null); document.body.style.overflow = ''; }}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100 flex-shrink-0 ml-2"
                >
                  <X className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 sm:p-6 min-h-0" style={{ WebkitOverflowScrolling: 'touch' }}>
                {selectedUserGoals.fitnessGoals ? (
                  <div className="space-y-4 sm:space-y-6">
                    <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Fitness Goal</h3>
                      <p className="text-gray-700 text-sm sm:text-base whitespace-pre-wrap break-words" style={{ overflowWrap: 'anywhere' }}>{selectedUserGoals.fitnessGoals?.goal || "Not specified"}</p>
                    </div>

                    <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Training Frequency</h3>
                      <p className="text-gray-700 text-sm sm:text-base">{selectedUserGoals.fitnessGoals?.trainingDays || "Not specified"} days per week</p>
                    </div>

                    <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Current Diet Plan</h3>
                      <p className="text-gray-700 text-sm sm:text-base whitespace-pre-wrap break-words" style={{ overflowWrap: 'anywhere' }}>{selectedUserGoals.fitnessGoals?.currentDiet || "Not specified"}</p>
                    </div>

                    <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Current Workout Plan</h3>
                      <p className="text-gray-700 text-sm sm:text-base whitespace-pre-wrap break-words" style={{ overflowWrap: 'anywhere' }}>{selectedUserGoals.fitnessGoals?.currentWorkout || "Not specified"}</p>
                    </div>

                    <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Food Allergies</h3>
                      <p className="text-gray-700 text-sm sm:text-base whitespace-pre-wrap break-words" style={{ overflowWrap: 'anywhere' }}>{selectedUserGoals.fitnessGoals?.allergies || "None reported"}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>This client hasn't filled out their fitness profile yet.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedUserPayments && (
        <PaymentDetailsModal
          isOpen={!!selectedUserPayments}
          onClose={() => setSelectedUserPayments(null)}
          user={selectedUserPayments}
          isAdmin={true}
        />
      )}

      <AddUserModal
        isOpen={showAddUserModal}
        onClose={() => setShowAddUserModal(false)}
        onUserAdded={() => {
          // Refresh the full dataset and reapply current filter
          fetchUsers();
          fetchNotifications(); // Refresh notifications
        }}
      />

      {/* Footer - Hidden on mobile */}
      <Footer className="hidden md:block" />

      {/* Mobile Bottom Navigation */}
      {isMobileView && (
        <AdminBottomNav
          activeTab={activeMobileTab}
          onTabChange={(tab) => {
            setActiveMobileTab(tab);
            // Auto-expand the relevant section when tab is clicked
            if (tab === 'clients') {
              setIsClientsExpanded(true);
              setIsMessagesExpanded(false);
            } else if (tab === 'messaging') {
              setIsClientsExpanded(false);
              setIsMessagesExpanded(true);
            }
          }}
          clientNotifications={adminNotifications.registration || 0}
          messagingNotifications={hasNewMessages ? 1 : 0}
        />
      )}
      {/* Exercise Manager Modal */}
      <ExerciseManager
        isOpen={showExerciseManager}
        onClose={() => setShowExerciseManager(false)}
      />
    </div>
  );
};

export default AdminDashboard;