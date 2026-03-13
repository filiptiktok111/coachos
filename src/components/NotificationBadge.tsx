import React from 'react';

interface NotificationBadgeProps {
  count: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showText?: boolean;
}

const NotificationBadge: React.FC<NotificationBadgeProps> = ({ 
  count, 
  size = 'md',
  className = '',
  showText = false
}) => {
  if (count <= 0) return null;
  
  // Determine size classes based on prop
  const sizeClasses = {
    sm: 'h-4 w-4 text-xs',
    md: 'h-5 w-5 text-xs',
    lg: 'h-6 w-6 text-sm'
  };
  
  const badgeClass = sizeClasses[size] || sizeClasses.md;
  
  return (
    <div className="flex items-center">
      <div className={`${badgeClass} flex items-center justify-center bg-red-500 text-white rounded-full font-bold ${className}`}>
        {count > 9 ? '9+' : count}
      </div>
      {showText && <span className="ml-1 text-sm font-medium text-gray-700">Notification{count > 1 ? 's' : ''}</span>}
    </div>
  );
};

export default NotificationBadge; 