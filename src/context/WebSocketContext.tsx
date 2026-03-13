import React, { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import websocketService from '../services/websocketService';
import { useAuth } from './AuthContext';

interface WebSocketContextType {
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  onNewMessage: (callback: (message: any) => void) => void;
  offNewMessage: () => void;
  onMessagesRead: (callback: (data: { recipientId: string }) => void) => void;
  offMessagesRead: () => void;
  onContactUpdate: (callback: () => void) => void;
  offContactUpdate: () => void;
  onNewNotification: (callback: (notification: any) => void) => void;
  offNewNotification: () => void;
  onNotificationCountUpdate: (callback: (counts: any) => void) => void;
  offNotificationCountUpdate: () => void;
  onAdminNotification: (callback: (notification: any) => void) => void;
  offAdminNotification: () => void;
  onUserTyping: (callback: (data: { userId: string; typing: boolean }) => void) => void;
  offUserTyping: () => void;
  onNewPendingReply: (callback: (pendingReplyData: any) => void) => void;
  offNewPendingReply: () => void;
  emitTypingStart: (recipientId: string) => void;
  emitTypingStop: (recipientId: string) => void;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const { user } = useAuth();
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const connectionCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get token from localStorage
  const getToken = (): string | null => {
    const tokenData = localStorage.getItem('auth_token');
    if (!tokenData) return null;
    
    const token = JSON.parse(tokenData);
    if (token.expiresAt < new Date().getTime()) {
      return null;
    }
    
    return token.token;
  };

  const connect = async (): Promise<void> => {
    const token = getToken();
    if (!token) {
      console.warn('Cannot connect to WebSocket: No authentication token');
      return;
    }

    try {
      await websocketService.connect(token);
      setIsConnected(true);
      console.log('WebSocket connected successfully');
    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
      setIsConnected(false);
    }
  };

  const disconnect = (): void => {
    websocketService.disconnect();
    setIsConnected(false);
    console.log('WebSocket disconnected');
  };

  // Connect to WebSocket when user is authenticated
  useEffect(() => {
    const token = getToken();
    if (user && token) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [user]);

  // 🔧 MEMORY LEAK FIX: Improved connection monitoring with proper cleanup
  useEffect(() => {
    const checkConnection = () => {
      const connected = websocketService.isConnected();
      if (connected !== isConnected) {
        setIsConnected(connected);
      }
    };

    // Clear any existing interval
    if (connectionCheckIntervalRef.current) {
      clearInterval(connectionCheckIntervalRef.current);
    }

    connectionCheckIntervalRef.current = setInterval(checkConnection, 5000);
    
    return () => {
      if (connectionCheckIntervalRef.current) {
        clearInterval(connectionCheckIntervalRef.current);
        connectionCheckIntervalRef.current = null;
      }
    };
  }, [isConnected]);

  // 🔧 MEMORY LEAK FIX: Improved auto-reconnect with timeout cleanup
  useEffect(() => {
    const handleDisconnect = () => {
      setIsConnected(false);
      
      // Clear any existing reconnect timeout
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      // Attempt to reconnect after a delay if user is still authenticated
      const token = getToken();
      if (user && token) {
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('Attempting to reconnect to WebSocket...');
          connect();
        }, 3000);
      }
    };

    const socket = websocketService.getSocket();
    if (socket) {
      // Remove any existing listeners to prevent accumulation
      socket.off('disconnect', handleDisconnect);
      socket.on('disconnect', handleDisconnect);
    }

    return () => {
      // 🔧 MEMORY LEAK FIX: Comprehensive cleanup
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      
      const socket = websocketService.getSocket();
      if (socket) {
        socket.off('disconnect', handleDisconnect);
      }
    };
  }, [user]);

  // 🔧 MEMORY LEAK FIX: Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      if (connectionCheckIntervalRef.current) {
        clearInterval(connectionCheckIntervalRef.current);
        connectionCheckIntervalRef.current = null;
      }
    };
  }, []);

  const contextValue: WebSocketContextType = {
    isConnected,
    connect,
    disconnect,
    onNewMessage: (callback) => websocketService.onNewMessage(callback),
    offNewMessage: () => websocketService.offNewMessage(),
    onMessagesRead: (callback) => websocketService.onMessagesRead(callback),
    offMessagesRead: () => websocketService.offMessagesRead(),
    onContactUpdate: (callback) => websocketService.onContactUpdate(callback),
    offContactUpdate: () => websocketService.offContactUpdate(),
    onNewNotification: (callback) => websocketService.onNewNotification(callback),
    offNewNotification: () => websocketService.offNewNotification(),
    onNotificationCountUpdate: (callback) => websocketService.onNotificationCountUpdate(callback),
    offNotificationCountUpdate: () => websocketService.offNotificationCountUpdate(),
    onAdminNotification: (callback) => websocketService.onAdminNotification(callback),
    offAdminNotification: () => websocketService.offAdminNotification(),
    onUserTyping: (callback) => websocketService.onUserTyping(callback),
    offUserTyping: () => websocketService.offUserTyping(),
    onNewPendingReply: (callback) => websocketService.onNewPendingReply(callback),
    offNewPendingReply: () => websocketService.offNewPendingReply(),
    emitTypingStart: (recipientId) => websocketService.emitTypingStart(recipientId),
    emitTypingStop: (recipientId) => websocketService.emitTypingStop(recipientId),
  };

  return (
    <WebSocketContext.Provider value={contextValue}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = (): WebSocketContextType => {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
}; 