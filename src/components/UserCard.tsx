import React, { useState } from 'react';
import { AuthUser } from '../types';
import { Mail, Dumbbell, Utensils, Pill as Pills, BarChart, Trash2, Target, CreditCard, Bot, Crown, User as UserIcon, MessageCircle } from 'lucide-react';
import NotificationBadge from './NotificationBadge';
import { updateUserAiGroup } from '../services/authService';

interface UserCardProps {
  user: AuthUser;
  onPlanClick: (type: 'workout' | 'meal' | 'supplement', title: string) => void;
  onViewProgress: () => void;
  onViewPayments?: () => void;
  onDelete: () => void;
  onViewGoals?: () => void;
  onMessage?: () => void;  // Open chat with this client
  notifications?: {
    workout?: number;
    meal?: number;
    supplement?: number;
    profile?: number;
    progress?: number;
    message?: number;  // Unread messages from this client
  };
  onGroupUpdate?: (userId: string, newGroup: 'noai' | 'vip' | 'ai') => void;
  isAdmin?: boolean;
  isNew?: boolean;  // Show NEW badge for newly registered clients
}

const UserCard: React.FC<UserCardProps> = ({
  user,
  onPlanClick,
  onViewProgress,
  onViewPayments,
  onDelete,
  onViewGoals,
  onMessage,
  notifications = {},
  onGroupUpdate,
  isAdmin = false,
  isNew = false
}) => {
  const [isUpdatingGroup, setIsUpdatingGroup] = useState(false);

  const handleGroupChange = async (newGroup: 'noai' | 'vip' | 'ai') => {
    if (newGroup === user.aiGroup) return;

    try {
      setIsUpdatingGroup(true);
      await updateUserAiGroup(user.id, newGroup);
      onGroupUpdate?.(user.id, newGroup);
    } catch (error: any) {
      console.error('Failed to update AI group:', error);
      alert(error.message || 'Failed to update AI group');
    } finally {
      setIsUpdatingGroup(false);
    }
  };

  const getGroupBadge = () => {
    const group = user.aiGroup || 'noai'; // Default to 'noai' if not set

    const styles = {
      'vip': 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-white',
      'noai': 'bg-gradient-to-r from-gray-400 to-gray-500 text-white',
      'ai': 'bg-gradient-to-r from-blue-400 to-blue-500 text-white'
    };

    const icons = {
      'vip': Crown,
      'noai': UserIcon,
      'ai': Bot
    };

    const labels = {
      'vip': 'VIP',
      'noai': 'No AI',
      'ai': 'AI'
    };

    const Icon = icons[group];

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[group]}`}>
        <Icon className="h-3 w-3 mr-1" />
        {labels[group]}
      </span>
    );
  };

  return (
    <div className="bg-white overflow-hidden shadow-md rounded-lg border border-gray-200 hover:shadow-lg transition-shadow">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full p-3">
              <span className="text-xl font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="ml-4 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-medium leading-6 text-gray-900">{user.name}</h3>
                {isNew && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-green-500 text-white animate-pulse">
                    NEW
                  </span>
                )}
                {/* AI Group Selector - Modern style inline with name on mobile */}
                {isAdmin && (
                  <div className="flex items-center gap-1.5 md:hidden">
                    <div className="relative">
                      <select
                        value={user.aiGroup || 'noai'}
                        onChange={(e) => handleGroupChange(e.target.value as 'noai' | 'vip' | 'ai')}
                        disabled={isUpdatingGroup}
                        className={`appearance-none text-xs font-semibold rounded-full px-2.5 py-1 pr-6 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 cursor-pointer transition-all shadow-sm ${(user.aiGroup || 'noai') === 'vip'
                            ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-white focus:ring-amber-400'
                            : (user.aiGroup || 'noai') === 'ai'
                              ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white focus:ring-blue-400'
                              : 'bg-gradient-to-r from-gray-400 to-gray-500 text-white focus:ring-gray-400'
                          }`}
                      >
                        <option value="noai">No AI</option>
                        <option value="vip">VIP ★</option>
                        <option value="ai">AI</option>
                      </select>
                      <svg className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-white/80 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                    {isUpdatingGroup && <span className="text-xs text-gray-400 animate-pulse">...</span>}
                  </div>
                )}
                {/* Gender badge inline with name on mobile */}
                {user.gender && (
                  <span className={`md:hidden inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${user.gender === 'Male'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-pink-100 text-pink-700'
                    }`}>
                    {user.gender === 'Male' ? '♂' : '♀'}
                  </span>
                )}
              </div>
              <div className="flex items-center mt-1 text-sm text-gray-500">
                <Mail className="h-4 w-4 mr-1" />
                <span>{user.email}</span>
              </div>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (window.confirm(`Are you sure you want to delete ${user.name}?`)) {
                onDelete();
              }
            }}
            className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
            title="Delete user"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <button
            onClick={() => onPlanClick('workout', 'Workout Plan')}
            className="w-full flex items-center justify-between px-4 py-2 text-sm text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100"
          >
            <div className="flex items-center">
              <Dumbbell className="h-4 w-4 mr-2 text-blue-500" />
              <span>Workout Plan</span>
            </div>
            <div className="flex items-center">
              <NotificationBadge count={notifications.workout || 0} size="sm" className="mr-2" />
              <span className="text-gray-400">Edit</span>
            </div>
          </button>

          <button
            onClick={() => onPlanClick('meal', 'Meal Plan')}
            className="w-full flex items-center justify-between px-4 py-2 text-sm text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100"
          >
            <div className="flex items-center">
              <Utensils className="h-4 w-4 mr-2 text-green-500" />
              <span>Meal Plan</span>
            </div>
            <div className="flex items-center">
              <NotificationBadge count={notifications.meal || 0} size="sm" className="mr-2" />
              <span className="text-gray-400">Edit</span>
            </div>
          </button>

          <button
            onClick={() => onPlanClick('supplement', 'Supplement Plan')}
            className="w-full flex items-center justify-between px-4 py-2 text-sm text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100"
          >
            <div className="flex items-center">
              <Pills className="h-4 w-4 mr-2 text-purple-500" />
              <span>Supplement Plan</span>
            </div>
            <div className="flex items-center">
              <NotificationBadge count={notifications.supplement || 0} size="sm" className="mr-2" />
              <span className="text-gray-400">Edit</span>
            </div>
          </button>

          {onViewGoals && (
            <button
              onClick={onViewGoals}
              className="w-full flex items-center justify-between px-4 py-2 text-sm text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100"
            >
              <div className="flex items-center">
                <Target className="h-4 w-4 mr-2 text-orange-500" />
                <span>See Client Goal</span>
              </div>
              <div className="flex items-center">
                <NotificationBadge count={notifications.profile || 0} size="sm" className="mr-2" />
                <span className="text-gray-400">View</span>
              </div>
            </button>
          )}

          <button
            onClick={onViewProgress}
            className="w-full flex items-center justify-between px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-md hover:from-indigo-600 hover:to-indigo-700"
          >
            <div className="flex items-center">
              <BarChart className="h-4 w-4 mr-2" />
              <span>View Progress</span>
            </div>
            <div className="flex items-center">
              <NotificationBadge count={notifications.progress || 0} size="sm" className="mr-2" />
            </div>
          </button>

          {onViewPayments && (
            <button
              onClick={onViewPayments}
              className="w-full flex items-center justify-between px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-green-400 to-green-500 rounded-md hover:from-green-500 hover:to-green-600 shadow-lg shadow-green-200 hover:shadow-green-300 transition-all duration-200"
            >
              <div className="flex items-center">
                <CreditCard className="h-4 w-4 mr-2" />
                <span>Payments</span>
              </div>
              <div className="flex items-center">
                <span className="text-green-100">Manage</span>
              </div>
            </button>
          )}

          {onMessage && (
            <button
              onClick={onMessage}
              className="w-full flex items-center justify-between px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-md hover:from-blue-600 hover:to-blue-700 shadow-lg shadow-blue-200 hover:shadow-blue-300 transition-all duration-200"
            >
              <div className="flex items-center">
                <MessageCircle className="h-4 w-4 mr-2" />
                <span>Message</span>
              </div>
              <div className="flex items-center">
                <NotificationBadge count={notifications.message || 0} size="sm" className="mr-2" />
              </div>
            </button>
          )}
        </div>

        {/* Gender badge - Only visible on desktop (moved to header on mobile) */}
        <div className="mt-3 hidden md:flex items-center space-x-2">
          {user.gender && (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.gender === 'Male'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-pink-100 text-pink-800'
              }`}>
              {user.gender}
            </span>
          )}
        </div>

        {/* AI Group Management - Only visible to admins on desktop (moved to header on mobile) */}
        {isAdmin && (
          <div className="mt-4 hidden md:block">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-gray-700">AI Group:</span>
                {getGroupBadge()}
              </div>
              <select
                value={user.aiGroup || 'noai'}
                onChange={(e) => handleGroupChange(e.target.value as 'noai' | 'vip' | 'ai')}
                disabled={isUpdatingGroup}
                className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              >
                <option value="noai">No AI</option>
                <option value="vip">VIP</option>
                <option value="ai">AI</option>
              </select>
            </div>
            {isUpdatingGroup && (
              <div className="text-xs text-gray-500 mt-1">Updating...</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserCard;