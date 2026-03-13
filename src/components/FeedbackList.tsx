import React, { useState, useEffect, useRef } from 'react';
import { getPlanFeedback } from '../services/authService';
import { MessageCircle, User, Calendar, Paperclip } from 'lucide-react';
import { useWebSocket } from '../context/WebSocketContext';

interface PlanFeedback {
  _id: string;
  userId: string;
  userName: string;
  planType: string;
  feedback: string;
  attachments?: { url: string; fileName: string; fileType: string }[];
  createdAt: string;
  read: boolean;
}

interface FeedbackListProps {
  planType?: string;
  userId?: string;
}

const FeedbackList: React.FC<FeedbackListProps> = ({ planType, userId }) => {
  const [feedback, setFeedback] = useState<PlanFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // 🚀 OPTIMIZED: No intervals used anymore
  const { isConnected, onNewNotification, offNewNotification } = useWebSocket();

  const getPlanTypeLabel = (type: string) => {
    switch (type) {
      case 'workout': return 'Workout Plan';
      case 'meal': return 'Meal Plan';
      case 'supplement': return 'Supplement Plan';
      default: return 'Unknown Plan';
    }
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const loadFeedback = async () => {
    try {
      setLoading(true);
      setError(null);
      const feedbackData = await getPlanFeedback(planType, userId);
      setFeedback(feedbackData);
    } catch (err: any) {
      console.error('Error loading feedback:', err);
      setError(err.message || 'Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();

    // 🚀 OPTIMIZED: Pure WebSocket-driven updates (no polling)
    const handleFeedbackNotification = (notification: any) => {
      if (notification.type === 'feedback_received' &&
        (!planType || notification.planType === planType) &&
        (!userId || notification.userId === userId)) {
        console.log('📬 FeedbackList: Received real-time feedback notification, refreshing...');
        loadFeedback();
      }
    };

    if (isConnected) {
      onNewNotification(handleFeedbackNotification);
    }

    // 🔧 MEMORY LEAK FIX: Comprehensive cleanup
    return () => {
      offNewNotification();
    };
  }, [planType, userId, isConnected]);

  // 🚀 OPTIMIZED: No cleanup needed - no intervals used

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative">
        {error}
      </div>
    );
  }

  if (feedback.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        <MessageCircle className="h-12 w-12 mx-auto text-gray-400 mb-3" />
        <p>No feedback available yet.</p>
        <p className="text-sm mt-2">When clients send feedback on their plans, it will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback.map((item) => (
        <div
          key={item._id}
          className={`bg-white border rounded-lg shadow-sm p-4 ${!item.read ? 'border-blue-300' : 'border-gray-200'}`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center mr-2">
                <User className="h-4 w-4 text-blue-600" />
              </div>
              <span className="font-medium">{item.userName}</span>
            </div>
            <div className="flex items-center text-sm text-gray-500">
              <Calendar className="h-3 w-3 mr-1" />
              <span>{formatDate(item.createdAt)}</span>
            </div>
          </div>

          <div className="mb-3 bg-blue-50 px-3 py-1 text-blue-700 text-sm inline-block rounded">
            {getPlanTypeLabel(item.planType)}
          </div>

          <div className="bg-gray-50 p-3 rounded whitespace-pre-wrap">
            {item.feedback}
          </div>
          {/* Display attachments */}
          {item.attachments && item.attachments.length > 0 && (
            <div className="mt-2 space-y-1">
              {item.attachments.map((att, idx) => (
                <a
                  key={idx}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 hover:underline bg-blue-50 px-3 py-2 rounded-lg"
                >
                  <Paperclip className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="truncate">{att.fileName}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default FeedbackList; 