import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ArrowLeft, CheckCheck, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface Notification {
    _id: string;
    userId: string;
    sourceUserId?: string;
    type: 'feedback_received' | 'profile_update' | 'new_user_registration' | 'plan_update';
    message: string;
    read: boolean;
    planType?: string;
    createdAt: string;
}

interface PaginationInfo {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasMore: boolean;
}

const NotificationsPage: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState<PaginationInfo>({
        currentPage: 1,
        totalPages: 1,
        totalCount: 0,
        hasMore: false
    });
    const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [showFilters, setShowFilters] = useState(false);

    const ITEMS_PER_PAGE = 20;

    const fetchNotifications = useCallback(async (page: number = 1) => {
        console.log('📋 NotificationsPage: fetchNotifications called, user:', user?.id);
        if (!user?.id) {
            console.log('📋 NotificationsPage: No user ID, skipping fetch');
            return;
        }

        try {
            setLoading(true);
            console.log('📋 NotificationsPage: Fetching notifications for user:', user.id);

            // Use the existing working endpoint that returns all notifications
            const response = await api.get(`/api/notifications/${user.id}`);
            console.log('📋 NotificationsPage: Received response:', response.data?.length || 0, 'notifications');

            let allNotifications: Notification[] = response.data || [];

            // Apply client-side filtering
            if (filter === 'read') {
                allNotifications = allNotifications.filter(n => n.read);
            } else if (filter === 'unread') {
                allNotifications = allNotifications.filter(n => !n.read);
            }

            if (typeFilter !== 'all') {
                allNotifications = allNotifications.filter(n => n.type === typeFilter);
            }

            // Calculate pagination
            const totalCount = allNotifications.length;
            const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
            const startIndex = (page - 1) * ITEMS_PER_PAGE;
            const paginatedNotifications = allNotifications.slice(startIndex, startIndex + ITEMS_PER_PAGE);

            setNotifications(paginatedNotifications);
            setPagination({
                currentPage: page,
                totalPages,
                totalCount,
                hasMore: page < totalPages
            });
            console.log('📋 NotificationsPage: Set', paginatedNotifications.length, 'notifications, page', page, 'of', totalPages);
        } catch (error) {
            console.error('📋 NotificationsPage: Failed to fetch notifications:', error);
        } finally {
            setLoading(false);
        }
    }, [user?.id, filter, typeFilter]);

    useEffect(() => {
        console.log('📋 NotificationsPage: useEffect triggered, user:', user?.id);
        if (user?.id) {
            fetchNotifications(1);
        }
    }, [user?.id, filter, typeFilter]);

    const handleMarkAsRead = async (notificationId: string) => {
        if (!user?.id) return;

        try {
            await api.post(`/api/notifications/${user.id}/mark-read`, {
                notificationIds: [notificationId]
            });

            setNotifications(prev =>
                prev.map(n => n._id === notificationId ? { ...n, read: true } : n)
            );
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        if (!user?.id) return;

        try {
            await api.post(`/api/notifications/${user.id}/mark-read`, {});

            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        } catch (error) {
            console.error('Failed to mark all as read:', error);
        }
    };

    const formatTimestamp = (timestamp: string) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffInMs = now.getTime() - date.getTime();
        const diffInMinutes = Math.floor(diffInMs / 60000);

        if (diffInMinutes < 1) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `${diffInHours}h ago`;

        const diffInDays = Math.floor(diffInHours / 24);
        if (diffInDays < 7) return `${diffInDays}d ago`;

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
        });
    };

    const getNotificationIcon = (type: string) => {
        switch (type) {
            case 'feedback_received':
                return '💬';
            case 'profile_update':
                return '👤';
            case 'new_user_registration':
                return '🎉';
            case 'plan_update':
                return '📋';
            default:
                return '🔔';
        }
    };

    const getNotificationTypeLabel = (type: string) => {
        switch (type) {
            case 'feedback_received':
                return 'Feedback';
            case 'profile_update':
                return 'Profile Update';
            case 'new_user_registration':
                return 'New Registration';
            case 'plan_update':
                return 'Plan Update';
            default:
                return 'Notification';
        }
    };

    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg">
                <div className="max-w-4xl mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <button
                                onClick={() => navigate('/admin')}
                                className="p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
                            >
                                <ArrowLeft className="h-5 w-5" />
                            </button>
                            <div className="flex items-center space-x-2">
                                <Bell className="h-6 w-6" />
                                <h1 className="text-xl font-bold">
                                    All Notifications
                                    <span className="ml-2 text-sm font-normal opacity-90">
                                        ({pagination.totalCount} total)
                                    </span>
                                </h1>
                            </div>
                        </div>

                        <div className="flex items-center space-x-2">
                            {unreadCount > 0 && (
                                <button
                                    onClick={handleMarkAllAsRead}
                                    className="flex items-center space-x-1 px-3 py-1.5 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg text-sm transition-colors"
                                >
                                    <CheckCheck className="h-4 w-4" />
                                    <span className="hidden sm:inline">Mark all read</span>
                                </button>
                            )}
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`p-2 rounded-lg transition-colors ${showFilters ? 'bg-white bg-opacity-30' : 'hover:bg-white hover:bg-opacity-20'
                                    }`}
                            >
                                <Filter className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    {/* Filters */}
                    {showFilters && (
                        <div className="mt-4 pt-4 border-t border-white border-opacity-20 flex flex-wrap gap-3">
                            <div className="flex items-center space-x-2">
                                <span className="text-sm opacity-80">Status:</span>
                                <select
                                    value={filter}
                                    onChange={(e) => setFilter(e.target.value as 'all' | 'unread' | 'read')}
                                    className="bg-white bg-opacity-20 border-0 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white focus:ring-opacity-50"
                                >
                                    <option value="all" className="text-gray-900">All</option>
                                    <option value="unread" className="text-gray-900">Unread</option>
                                    <option value="read" className="text-gray-900">Read</option>
                                </select>
                            </div>

                            <div className="flex items-center space-x-2">
                                <span className="text-sm opacity-80">Type:</span>
                                <select
                                    value={typeFilter}
                                    onChange={(e) => setTypeFilter(e.target.value)}
                                    className="bg-white bg-opacity-20 border-0 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white focus:ring-opacity-50"
                                >
                                    <option value="all" className="text-gray-900">All Types</option>
                                    <option value="feedback_received" className="text-gray-900">Feedback</option>
                                    <option value="profile_update" className="text-gray-900">Profile Updates</option>
                                    <option value="new_user_registration" className="text-gray-900">New Registrations</option>
                                    <option value="plan_update" className="text-gray-900">Plan Updates</option>
                                </select>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="max-w-4xl mx-auto px-4 py-6">
                {loading ? (
                    <div className="flex justify-center items-center py-12">
                        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                        <Bell className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
                        <p className="text-gray-500">
                            {filter !== 'all' || typeFilter !== 'all'
                                ? 'No notifications match your current filters.'
                                : 'You don\'t have any notifications yet.'}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Notifications List */}
                        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                            {notifications.map((notification, index) => (
                                <div
                                    key={notification._id}
                                    onClick={() => !notification.read && handleMarkAsRead(notification._id)}
                                    className={`px-4 sm:px-6 py-4 ${index !== notifications.length - 1 ? 'border-b border-gray-100' : ''
                                        } ${!notification.read ? 'bg-blue-50 cursor-pointer hover:bg-blue-100' : 'hover:bg-gray-50'} transition-colors`}
                                >
                                    <div className="flex items-start space-x-3">
                                        <span className="text-2xl flex-shrink-0">{getNotificationIcon(notification.type)}</span>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <p className={`text-sm ${!notification.read ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                                                        {notification.message}
                                                    </p>
                                                    <div className="flex items-center mt-1 space-x-2">
                                                        <span className="text-xs text-gray-500">
                                                            {formatTimestamp(notification.createdAt)}
                                                        </span>
                                                        <span className="text-xs text-gray-400">•</span>
                                                        <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                                            {getNotificationTypeLabel(notification.type)}
                                                        </span>
                                                    </div>
                                                </div>
                                                {!notification.read && (
                                                    <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2"></span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Pagination */}
                        {pagination.totalPages > 1 && (
                            <div className="mt-6 flex items-center justify-between">
                                <p className="text-sm text-gray-600">
                                    Showing {((pagination.currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(pagination.currentPage * ITEMS_PER_PAGE, pagination.totalCount)} of {pagination.totalCount}
                                </p>
                                <div className="flex items-center space-x-2">
                                    <button
                                        onClick={() => fetchNotifications(pagination.currentPage - 1)}
                                        disabled={pagination.currentPage === 1}
                                        className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-colors"
                                    >
                                        <ChevronLeft className="h-5 w-5" />
                                    </button>
                                    <span className="text-sm text-gray-600">
                                        Page {pagination.currentPage} of {pagination.totalPages}
                                    </span>
                                    <button
                                        onClick={() => fetchNotifications(pagination.currentPage + 1)}
                                        disabled={!pagination.hasMore}
                                        className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-colors"
                                    >
                                        <ChevronRight className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default NotificationsPage;
