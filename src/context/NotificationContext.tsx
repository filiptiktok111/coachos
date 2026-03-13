import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';
import api from '../services/api';

interface NotificationMessage {
  id: string;
  type: 'feedback' | 'progress' | 'profile' | 'registration';
  message: string;
  userName: string;
  planType?: string;
  timestamp: string;
  read: boolean;
}

interface NotificationContextType {
  notifications: NotificationMessage[];
  totalUnreadCount: number;
  totalCount: number;
  addNotification: (notification: Omit<NotificationMessage, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  refreshNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const { user } = useAuth();

  const totalUnreadCount = notifications.filter(n => !n.read).length;

  // Fetch notifications from backend
  const fetchNotifications = useCallback(async () => {
    console.log('🔔 NotificationContext: fetchNotifications called, user:', user?.id, 'role:', user?.role);
    if (!user?.id) {
      console.log('🔔 NotificationContext: Skipping fetch - no user');
      return;
    }

    try {
      console.log('🔔 NotificationContext: Fetching notifications for user:', user.id);
      const response = await api.get(`/api/notifications/${user.id}`);
      const backendNotifications = response.data;
      console.log('🔔 NotificationContext: Received', backendNotifications?.length || 0, 'notifications from backend');

      // Transform backend notifications to match our interface
      const transformedNotifications: NotificationMessage[] = backendNotifications.map((n: any) => ({
        id: n._id,
        type: n.type === 'feedback_received' ? 'feedback' :
          n.type === 'new_user_registration' ? 'registration' :
            n.type === 'profile_update' ? 'profile' :
              'progress',
        message: n.message,
        userName: '',
        planType: n.planType,
        timestamp: n.createdAt,
        read: n.read
      }));

      console.log('🔔 NotificationContext: Setting', transformedNotifications.length, 'transformed notifications');
      setNotifications(transformedNotifications);
      setTotalCount(transformedNotifications.length);
    } catch (error) {
      console.error('🔔 NotificationContext: Failed to fetch notifications:', error);
    }
  }, [user?.id, user?.role]);

  // Fetch notifications on mount and when user changes
  useEffect(() => {
    console.log('🔔 NotificationContext: useEffect triggered, user:', user?.id, 'role:', user?.role);
    if (user?.id) {
      fetchNotifications();
    }
  }, [user?.id, fetchNotifications]);

  const addNotification = (notification: Omit<NotificationMessage, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: NotificationMessage = {
      ...notification,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications(prev => [newNotification, ...prev]);
    setTotalCount(prev => prev + 1);
  };

  const markAsRead = async (notificationId: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === notificationId
          ? { ...notification, read: true }
          : notification
      )
    );

    // Also update on backend
    if (user?.id) {
      try {
        await api.post(`/api/notifications/${user.id}/mark-read`, {
          notificationIds: [notificationId]
        });
      } catch (error) {
        console.error('Failed to mark notification as read on backend:', error);
      }
    }
  };

  const markAllAsRead = async () => {
    setNotifications(prev =>
      prev.map(notification => ({ ...notification, read: true }))
    );

    // Also update on backend
    if (user?.id) {
      try {
        await api.post(`/api/notifications/${user.id}/mark-read`, {});
      } catch (error) {
        console.error('Failed to mark all as read on backend:', error);
      }
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
    setTotalCount(0);
  };

  const refreshNotifications = () => {
    fetchNotifications();
  };

  return (
    <NotificationContext.Provider value={{
      notifications,
      totalUnreadCount,
      totalCount,
      addNotification,
      markAsRead,
      markAllAsRead,
      clearNotifications,
      refreshNotifications,
    }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};