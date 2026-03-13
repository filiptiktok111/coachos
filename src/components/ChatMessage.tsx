import React from 'react';
import { Message } from '../types';

interface ChatMessageProps {
  message: Message;
  isCurrentUser: boolean;
}

// Simple date formatter function to avoid using date-fns
const formatTime = (dateString: string): string => {
  const date = new Date(dateString);
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12; // Convert 0 to 12 for 12 AM
  
  const day = date.getDate();
  const month = date.toLocaleString('default', { month: 'short' });
  
  return `${month} ${day}, ${displayHours}:${minutes} ${ampm}`;
};

const ChatMessage: React.FC<ChatMessageProps> = ({ message, isCurrentUser }) => {
  // Format timestamp
  const formattedTime = formatTime(message.createdAt);
  
  return (
    <div className={`flex mb-4 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
      <div 
        className={`max-w-[75%] px-4 py-2 rounded-lg ${
          isCurrentUser 
            ? 'bg-blue-600 text-white rounded-br-none' 
            : 'bg-gray-200 text-gray-800 rounded-bl-none'
        }`}
      >
        <div className="text-sm">{message.content}</div>
        <div className={`text-xs mt-1 ${isCurrentUser ? 'text-blue-100' : 'text-gray-500'}`}>
          {formattedTime}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage; 