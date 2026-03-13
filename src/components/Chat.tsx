import React, { useState, useEffect, useRef } from 'react';
import { Message, AuthUser } from '../types';
import { getConversation, sendMessage, markMessagesAsRead } from '../services/chatService';
import { useWebSocket } from '../context/WebSocketContext';
import ChatMessage from './ChatMessage';
import PendingAIReply from './PendingAIReply';
import { getPendingReplies, approveReply, rejectReply, PendingReply } from '../services/aiService';
import { Send, Bot } from 'lucide-react';

interface ChatProps {
  currentUser: AuthUser;
  otherUser: {
    id: string;
    name: string;
    aiGroup?: 'noai' | 'vip' | 'ai';
  };
  onNewMessage?: () => void;
}

const Chat: React.FC<ChatProps> = ({ currentUser, otherUser, onNewMessage }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const [pendingReplies, setPendingReplies] = useState<PendingReply[]>([]);
  const [loadingPendingReplies, setLoadingPendingReplies] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // 🚀 OPTIMIZED: Message caching
  const messagesCacheRef = useRef<{ [conversationId: string]: { data: Message[]; timestamp: number } }>({});
  const pendingRepliesCacheRef = useRef<{ [conversationId: string]: { data: PendingReply[]; timestamp: number } }>({});
  const CACHE_DURATION = 30000; // 30 seconds
  const hasLoadedRef = useRef<{ [conversationId: string]: boolean }>({});

  const webSocketContext = useWebSocket();

  const conversationId = [currentUser.id, otherUser.id].sort().join('-');
  const isAdmin = currentUser.role === 'admin';

  // 🤖 NEW: Check if contact is in AI group - only load AI services for AI group users
  const isContactInAIGroup = otherUser.aiGroup === 'ai';
  const shouldLoadAIServices = isAdmin && isContactInAIGroup;

  // 🤖 AI Service loading decision (admin only)
  if (isAdmin) {
    console.log(`🤖 Chat: Contact ${otherUser.name} AI Group: ${otherUser.aiGroup || 'none'}, Should load AI services: ${shouldLoadAIServices}`);
  }

  const scrollToBottom = () => {
    // Use scrollTop on the container to prevent page-level scrolling
    // This only scrolls within the chat messages container, not the entire page
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  };

  // 🚀 OPTIMIZED: Load pending replies with caching - ONLY for AI group users
  const loadPendingReplies = async (forceRefresh = false) => {
    if (!shouldLoadAIServices) {
      console.log('🚫 Chat: Skipping AI replies - user not in AI group or not admin');
      return;
    }

    try {
      // Check cache first
      if (!forceRefresh && pendingRepliesCacheRef.current[conversationId]) {
        const { data, timestamp } = pendingRepliesCacheRef.current[conversationId];
        const isExpired = Date.now() - timestamp > CACHE_DURATION;

        if (!isExpired) {
          console.log('📦 Chat: Using cached AI replies for', conversationId);
          setPendingReplies(data);
          setAiError(null);
          return;
        }
      }

      setLoadingPendingReplies(true);
      console.log('🤖 Chat: Loading pending AI replies for AI group user:', conversationId);
      const replies = await getPendingReplies(conversationId);

      // Update cache
      pendingRepliesCacheRef.current[conversationId] = {
        data: replies,
        timestamp: Date.now()
      };

      setPendingReplies(replies);
      setAiError(null);
      console.log('📊 Chat: Loaded', replies.length, 'pending AI replies');
    } catch (err: any) {
      console.error('❌ Chat: Failed to load pending AI replies:', err);
      setAiError('Failed to load AI suggestions');
    } finally {
      setLoadingPendingReplies(false);
    }
  };

  // 🚀 OPTIMIZED: Load messages with smart caching
  const loadMessages = async (forceRefresh = false) => {
    try {
      // Check if we've already loaded this conversation and it's not a forced refresh
      if (!forceRefresh && hasLoadedRef.current[conversationId]) {
        // Check cache
        if (messagesCacheRef.current[conversationId]) {
          const { data, timestamp } = messagesCacheRef.current[conversationId];
          const isExpired = Date.now() - timestamp > CACHE_DURATION;

          if (!isExpired) {
            console.log('📦 Chat: Using cached messages for', conversationId);
            setMessages(data);
            setError(null);

            // Only load AI replies if admin AND contact is in AI group
            if (shouldLoadAIServices) {
              await loadPendingReplies();
            }
            return;
          }
        }
      }

      console.log('🔄 Chat: Fetching fresh messages for', conversationId);
      setLoading(true);
      const conversation = await getConversation(otherUser.id);

      // Update cache
      messagesCacheRef.current[conversationId] = {
        data: conversation,
        timestamp: Date.now()
      };

      setMessages(conversation);
      setError(null);

      // Mark as loaded
      hasLoadedRef.current[conversationId] = true;

      // Mark messages as read only if there are unread messages
      const hasUnreadMessages = conversation.some(msg =>
        msg.sender._id === otherUser.id && !msg.read
      );

      if (hasUnreadMessages) {
        await markMessagesAsRead(otherUser.id);
      }

      // Only load AI replies if admin AND contact is in AI group
      if (shouldLoadAIServices) {
        await loadPendingReplies(forceRefresh);
      } else {
        console.log('🚫 Chat: Skipping AI replies load - user not in AI group');
      }
    } catch (err: any) {
      console.error('Failed to load messages:', err);
      setError('Failed to load messages. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // 🤖 NEW: AI Reply Handlers - OPTIMIZED
  const handleApproveReply = async (replyId: string, editedText?: string) => {
    try {
      console.log('✅ Chat: Approving AI reply:', replyId);
      await approveReply(replyId, editedText);

      // Remove approved reply from pending list immediately
      setPendingReplies(prev => prev.filter(reply => reply._id !== replyId));

      // 🚀 OPTIMIZED: Don't refetch messages - WebSocket will handle the new message
      // The admin message will arrive via WebSocket event automatically
      console.log('✅ Chat: AI reply approved, waiting for WebSocket message...');
    } catch (error: any) {
      console.error('❌ Chat: Error approving AI reply:', error);
      setAiError(error.message || 'Failed to approve reply');
    }
  };

  const handleRejectReply = async (replyId: string) => {
    try {
      console.log('❌ Chat: Rejecting AI reply:', replyId);
      await rejectReply(replyId);

      // Remove rejected reply from pending list immediately
      setPendingReplies(prev => prev.filter(reply => reply._id !== replyId));

      console.log('✅ Chat: AI reply rejected successfully');
    } catch (error: any) {
      console.error('❌ Chat: Error rejecting AI reply:', error);
      setAiError(error.message || 'Failed to reject reply');
    }
  };

  // Enhanced WebSocket setup with AI functionality - OPTIMIZED
  useEffect(() => {
    console.log('🔄 Chat: Setting up WebSocket listeners for conversation');

    // Load messages for this conversation (will use cache if available)
    loadMessages().then(() => {
      if (isInitialLoad) {
        setTimeout(() => {
          scrollToBottom();
          setIsInitialLoad(false);
        }, 100);
      }
    });

    // Load AI replies if applicable
    if (shouldLoadAIServices) {
      loadPendingReplies();
    }

    if (!webSocketContext) {
      console.error('❌ WebSocket context not available');
      return;
    }

    const {
      onNewMessage: onWSNewMessage,
      offNewMessage,
      onMessagesRead,
      offMessagesRead,
      onUserTyping,
      offUserTyping,
      // 🤖 NEW: AI WebSocket handlers
      onNewPendingReply,
      offNewPendingReply
    } = webSocketContext;

    const handleNewMessage = (message: any) => {
      console.log('🎯 WebSocket: Received new message', {
        id: message._id,
        from: message.sender?.name,
        to: message.recipient?.name
      });

      // Check if message belongs to current conversation
      const belongsToConversation =
        (message.sender._id === otherUser.id && message.recipient._id === currentUser.id) ||
        (message.sender._id === currentUser.id && message.recipient._id === otherUser.id);

      if (belongsToConversation) {
        console.log('✅ Message belongs to conversation, processing...');
        setMessages(prev => {
          const exists = prev.some(m => m._id === message._id);
          if (!exists) {
            console.log('✅ Adding new message to chat');

            // Remove any optimistic message that matches this real message
            const filteredMessages = prev.filter(m => {
              if (m._id?.startsWith('temp-') && m.content === message.content && m.sender._id === message.sender._id) {
                console.log('🧹 Removing optimistic message:', m._id);
                return false;
              }
              return true;
            });

            const newMessages = [...filteredMessages, message];
            setTimeout(scrollToBottom, 100);
            return newMessages;
          }
          console.log('⚠️ Message already exists, skipping');
          return prev;
        });

        if (message.sender._id === otherUser.id) {
          markMessagesAsRead(otherUser.id);
        }
      }
    };

    const handleMessagesRead = (data: { recipientId: string }) => {
      if (data.recipientId === currentUser.id) {
        setMessages(prev => prev.map(msg =>
          msg.sender._id === currentUser.id && msg.recipient._id === otherUser.id
            ? { ...msg, read: true }
            : msg
        ));
      }
    };

    const handleUserTyping = (data: { userId: string; typing: boolean }) => {
      if (data.userId === otherUser.id) {
        setTyping(data.typing);
      }
    };

    // 🤖 Handle new pending AI replies
    const handleNewPendingReply = (pendingReplyData: any) => {
      if (!shouldLoadAIServices) {
        return;
      }

      console.log('🤖 Chat: Received new pending AI reply:', pendingReplyData);

      // Check if this pending reply is for the current conversation
      const currentConversationId = [currentUser.id, otherUser.id].sort().join('-');
      if (pendingReplyData.conversationId === currentConversationId) {
        loadPendingReplies(true);
      }
    };

    // Register WebSocket listeners
    try {
      console.log('✅ Registering WebSocket listeners');

      if (onWSNewMessage) {
        onWSNewMessage(handleNewMessage);
      }

      if (onMessagesRead) {
        onMessagesRead(handleMessagesRead);
      }

      // 🤖 NEW: AI service event listeners
      if (shouldLoadAIServices && onNewPendingReply) {
        onNewPendingReply(handleNewPendingReply);
      }

      if (onUserTyping) {
        onUserTyping(handleUserTyping);
      }

    } catch (error) {
      console.error('❌ Error registering WebSocket listeners:', error);
    }

    return () => {
      try {
        console.log('🧹 Cleaning up WebSocket listeners...');
        if (offNewMessage) {
          offNewMessage();
          console.log('🧹 New message listener removed');
        }
        if (offMessagesRead) {
          offMessagesRead();
          console.log('🧹 Messages read listener removed');
        }
        if (offUserTyping) {
          offUserTyping();
          console.log('🧹 User typing listener removed');
        }

        if (shouldLoadAIServices && offNewPendingReply) {
          offNewPendingReply();
          console.log('🧹 AI listener removed');
        }
        console.log('✅ All WebSocket listeners cleaned up');
      } catch (error) {
        console.error('❌ Error cleaning up WebSocket listeners:', error);
      }
    };
  }, [otherUser.id, currentUser.id, webSocketContext, shouldLoadAIServices]);

  const handleInputChange = (value: string) => {
    setNewMessage(value);

    if (!webSocketContext?.emitTypingStart || !webSocketContext?.emitTypingStop) {
      return;
    }

    if (value.length > 0) {
      webSocketContext.emitTypingStart(otherUser.id);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        webSocketContext.emitTypingStop(otherUser.id);
      }, 2000);
    } else {
      webSocketContext.emitTypingStop(otherUser.id);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim()) return;

    const messageText = newMessage.trim();

    const tempId = `temp-${Date.now()}`;

    const optimisticMessage: Message = {
      _id: tempId,
      content: messageText,
      sender: {
        _id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        role: currentUser.role
      },
      recipient: {
        _id: otherUser.id,
        name: otherUser.name,
        email: '',
        role: ''
      },
      read: false,
      createdAt: new Date().toISOString()
    };

    console.log('📤 Sending message optimistically:', optimisticMessage);

    setMessages(prev => [...prev, optimisticMessage]);
    setNewMessage('');
    setError(null);

    setTimeout(scrollToBottom, 50);

    if (webSocketContext?.emitTypingStop) {
      webSocketContext.emitTypingStop(otherUser.id);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    try {
      console.log('🚀 Sending message to server...');
      const sentMessage = await sendMessage(otherUser.id, messageText);
      console.log('✅ Message sent successfully:', sentMessage);

      // Remove the optimistic message immediately after API success
      setMessages(prev => {
        const filteredMessages = prev.filter(msg => msg._id !== tempId);
        console.log('🧹 Cleaned up optimistic message after API success');
        return filteredMessages;
      });

      if (onNewMessage) {
        onNewMessage();
      }
    } catch (err: any) {
      console.error('❌ Failed to send message:', err);
      setError('Failed to send message. Please try again.');

      // Only remove optimistic message on error
      setMessages(prev => prev.filter(msg => msg._id !== tempId));

      setNewMessage(messageText);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b p-3 shadow-sm">
        <h3 className="text-lg font-medium">
          {otherUser.name}
          {typing && (
            <span className="text-sm text-gray-500 ml-2">
              is typing...
            </span>
          )}
        </h3>
      </div>

      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-2 sm:p-4 bg-gray-50"
      >
        {loading && messages.length === 0 ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-3 rounded relative text-sm">
            {error}
          </div>
        ) : messages.length === 0 && (!isAdmin || pendingReplies.length === 0) ? (
          <div className="flex justify-center items-center h-full text-gray-500 text-sm sm:text-base px-4 text-center">
            No messages yet. Start the conversation!
          </div>
        ) : (
          <>
            {/* Regular Messages */}
            {messages.map((message) => (
              <ChatMessage
                key={message._id}
                message={message}
                isCurrentUser={isAdmin ? message.sender._id !== otherUser.id : message.sender._id === currentUser.id}
              />
            ))}

            {/* 🤖 NEW: AI Pending Replies Section (Admin Only) */}
            {isAdmin && shouldLoadAIServices && (
              <>
                {/* AI Error Display */}
                {aiError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-3 rounded my-2 text-sm">
                    <div className="flex items-center space-x-2">
                      <Bot className="w-4 h-4 flex-shrink-0" />
                      <span className="break-words">{aiError}</span>
                    </div>
                  </div>
                )}

                {/* Pending AI Replies */}
                {loadingPendingReplies ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="flex items-center space-x-2 text-blue-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-600"></div>
                      <span className="text-sm">Loading AI suggestions...</span>
                    </div>
                  </div>
                ) : pendingReplies.length > 0 ? (
                  <>
                    {/* AI Section Header */}
                    <div className="flex items-center space-x-2 py-2 mt-4 border-t border-blue-200">
                      <Bot className="w-4 sm:w-5 h-4 sm:h-5 text-blue-600 flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-medium text-blue-800">
                        AI Suggestions ({pendingReplies.length})
                      </span>
                    </div>

                    {/* Render Pending AI Replies */}
                    {pendingReplies.map((pendingReply) => (
                      <PendingAIReply
                        key={pendingReply._id}
                        pendingReply={pendingReply}
                        onApprove={handleApproveReply}
                        onReject={handleRejectReply}
                        loading={loading}
                      />
                    ))}
                  </>
                ) : messages.length > 0 && (
                  <div className="flex items-center justify-center py-2 text-gray-400 text-xs sm:text-sm">
                    <Bot className="w-4 h-4 mr-1 flex-shrink-0" />
                    <span>No AI suggestions available</span>
                  </div>
                )}
              </>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="bg-white border-t p-2 sm:p-3">
        <form onSubmit={handleSendMessage} className="flex items-center gap-1">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 border border-gray-300 rounded-l-lg px-3 sm:px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base min-w-0"
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="bg-blue-600 text-white rounded-r-lg px-3 sm:px-4 py-2 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 flex-shrink-0"
          >
            <Send className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chat; 