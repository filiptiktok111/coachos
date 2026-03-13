import { io, Socket } from 'socket.io-client';

class WebSocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private connectionAttempts = 0;
  private maxRetries = 3;
  private pendingListeners: Array<() => void> = [];

  // Get WebSocket URL based on environment
  private getWebSocketURL(): string {
    let wsUrl: string;
    
    if (import.meta.env.PROD) {
      // Production - use environment variable or fallback
      wsUrl = import.meta.env.VITE_WEBSOCKET_URL || 'https://client-api.onrender.com';
      console.log('🔧 Production WebSocket URL from VITE_WEBSOCKET_URL:', import.meta.env.VITE_WEBSOCKET_URL);
      console.log('🔧 Using WebSocket URL:', wsUrl);
    } else {
      // Development - use local backend
      wsUrl = 'http://localhost:3000';
      console.log('🔧 Development WebSocket URL:', wsUrl);
    }
    
    return wsUrl;
  }

  // Initialize WebSocket connection with enhanced debugging
  public connect(authToken: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.token = authToken;
      this.connectionAttempts++;
      
      const socketUrl = this.getWebSocketURL();
      console.log(`🚀 [Attempt ${this.connectionAttempts}/${this.maxRetries}] Connecting to WebSocket server:`, socketUrl);
      console.log('🔑 Using auth token:', authToken ? authToken.substring(0, 20) + '...' : 'NO TOKEN');
      console.log('🌍 Environment:', import.meta.env.MODE);
      console.log('🔧 Available env vars:', Object.keys(import.meta.env).filter(key => key.startsWith('VITE_')));

      // Disconnect existing connection
      if (this.socket) {
        console.log('🔄 Disconnecting existing socket before reconnecting');
        this.socket.disconnect();
        this.socket = null;
      }

      this.socket = io(socketUrl, {
        auth: {
          token: authToken
        },
        transports: ['websocket', 'polling'],
        timeout: 15000,
        forceNew: true,
        autoConnect: true
      });

      // Enhanced connection event handlers
      this.socket.on('connect', () => {
        console.log('✅ CONNECTED to WebSocket server!');
        console.log('🔗 Socket ID:', this.socket?.id);
        console.log('🔗 Transport:', this.socket?.io.engine.transport.name);
        console.log('🚀 Connection established successfully');
        this.connectionAttempts = 0; // Reset counter on success
        
        // Execute any pending listener registrations
        console.log(`🔄 Executing ${this.pendingListeners.length} pending listener registrations`);
        this.pendingListeners.forEach(registerListener => registerListener());
        this.pendingListeners = [];
        
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ WebSocket connection error:', error);
        console.error('🔍 Error details:', {
          message: error.message,
          type: (error as any).type || 'unknown',
          context: (error as any).context || 'none'
        });
        
        if (this.connectionAttempts < this.maxRetries) {
          console.log(`🔄 Retrying connection in 3 seconds... (${this.connectionAttempts}/${this.maxRetries})`);
          setTimeout(() => {
            this.connect(authToken);
          }, 3000);
        } else {
          console.error('💀 Max connection attempts reached. Giving up.');
          reject(error);
        }
      });

      this.socket.on('disconnect', (reason) => {
        console.log('🔌 Disconnected from WebSocket server:', reason);
        console.log('🔍 Disconnect details:', {
          reason,
          socketId: this.socket?.id,
          timestamp: new Date().toISOString()
        });
      });

      // Enhanced authentication and error handling
      this.socket.on('error', (error) => {
        console.error('🚫 WebSocket error:', error);
        if (error.message === 'Authentication token required' || 
            error.message === 'Invalid authentication token') {
          console.error('🚫 Authentication failed - disconnecting');
          this.disconnect();
        }
      });

      // Debug all events
      this.socket.onAny((event, ...args) => {
        console.log(`📡 WebSocket Event [${event}]:`, args);
      });

      // Connection timeout fallback
      setTimeout(() => {
        if (!this.socket?.connected) {
          console.error('⏰ Connection timeout - WebSocket failed to connect within 15 seconds');
          reject(new Error('Connection timeout'));
        }
      }, 15000);
    });
  }

  // Disconnect from WebSocket
  public disconnect(): void {
    if (this.socket) {
      console.log('🔌 Disconnecting from WebSocket server');
      this.socket.disconnect();
      this.socket = null;
    }
    this.token = null;
    this.connectionAttempts = 0;
    this.pendingListeners = []; // Clear pending listeners
  }

  // Check if connected with detailed status
  public isConnected(): boolean {
    const connected = this.socket?.connected || false;
    console.log('🔍 Connection status check:', {
      connected,
      socketExists: !!this.socket,
      socketId: this.socket?.id,
      transport: this.socket?.io.engine?.transport?.name,
      pendingListeners: this.pendingListeners.length
    });
    return connected;
  }

  // Enhanced reconnect with retry logic
  public reconnect(): void {
    if (this.token) {
      console.log('🔄 Reconnecting to WebSocket...');
      this.disconnect();
      this.connect(this.token);
    } else {
      console.error('🚫 Cannot reconnect: No token available');
    }
  }

  // 🚀 ENHANCED: Message event listeners with comprehensive debugging
  public onNewMessage(callback: (message: any) => void): void {
    console.log('🎯 Frontend: Registering new_message listener');
    
    const registerListener = () => {
      if (!this.socket) {
        console.error('❌ Cannot register new_message listener: Socket not available');
        return;
      }
      
      // Remove any existing listener to prevent duplicates
      this.socket.off('new_message');
      
      this.socket.on('new_message', (message) => {
        console.log('📨 Frontend: Received new_message event:', {
          id: message._id,
          sender: message.sender?.name,
          recipient: message.recipient?.name,
          content: message.content?.substring(0, 50) + '...',
          timestamp: new Date().toISOString()
        });
        callback(message);
      });
      console.log('✅ new_message listener registered successfully');
    };
    
    if (this.socket?.connected) {
      registerListener();
    } else {
      console.log('⏳ Socket not connected, queuing new_message listener registration');
      this.pendingListeners.push(registerListener);
    }
  }

  public offNewMessage(): void {
    console.log('🔇 Frontend: Removing new_message listener');
    this.socket?.off('new_message');
  }

  public onMessagesRead(callback: (data: { recipientId: string }) => void): void {
    console.log('📖 Frontend: Registering messages_read listener');
    this.socket?.on('messages_read', (data) => {
      console.log('📖 Frontend: Received messages_read event:', data);
      callback(data);
    });
  }

  public offMessagesRead(): void {
    this.socket?.off('messages_read');
  }

  public onContactUpdate(callback: () => void): void {
    this.socket?.on('contact_update', callback);
  }

  public offContactUpdate(): void {
    this.socket?.off('contact_update');
  }

  // Notification event listeners
  public onNewNotification(callback: (notification: any) => void): void {
    console.log('🔔 Frontend: Registering new_notification listener');
    
    const registerListener = () => {
      if (!this.socket) {
        console.error('❌ Cannot register new_notification listener: Socket not available');
        return;
      }
      
      // Remove any existing listeners first to prevent duplicates
      this.socket.off('new_notification');
      
      this.socket.on('new_notification', (notification) => {
        console.log('🔔 Frontend: Received new_notification event:', {
          id: notification._id,
          type: notification.type,
          planType: notification.planType,
          message: notification.message,
          userId: notification.userId,
          timestamp: new Date().toISOString()
        });
        
        // Special logging for plan updates
        if (notification.type === 'plan_update') {
          console.log('📋 Frontend: This is a PLAN UPDATE notification!');
          console.log('📋 Frontend: Plan type:', notification.planType);
          console.log('📋 Frontend: Calling callback...');
        }
        
        console.log('📋 Frontend: About to call notification callback');
        callback(notification);
        console.log('📋 Frontend: Notification callback completed');
      });
      console.log('✅ new_notification listener registered successfully');
    };
    
    if (this.socket?.connected) {
      registerListener();
    } else {
      console.log('⏳ Socket not connected, queuing new_notification listener registration');
      this.pendingListeners.push(registerListener);
    }
  }

  public offNewNotification(): void {
    console.log('🔇 Frontend: Removing new_notification listener');
    this.socket?.off('new_notification');
  }

  public onNotificationCountUpdate(callback: (counts: any) => void): void {
    console.log('🔢 Frontend: Registering notification_count_update listener');
    
    const registerListener = () => {
      if (!this.socket) {
        console.error('❌ Cannot register notification_count_update listener: Socket not available');
        return;
      }
      
      // Remove any existing listeners first to prevent duplicates
      this.socket.off('notification_count_update');
      
      this.socket.on('notification_count_update', (counts) => {
        console.log('🔢 Frontend: Received notification_count_update event:', counts);
        console.log('🔢 Frontend: About to call count update callback');
        callback(counts);
        console.log('🔢 Frontend: Count update callback completed');
      });
      console.log('✅ notification_count_update listener registered successfully');
    };
    
    if (this.socket?.connected) {
      registerListener();
    } else {
      console.log('⏳ Socket not connected, queuing notification_count_update listener registration');
      this.pendingListeners.push(registerListener);
    }
  }

  public offNotificationCountUpdate(): void {
    this.socket?.off('notification_count_update');
  }

  public onAdminNotification(callback: (notification: any) => void): void {
    this.socket?.on('admin_notification', callback);
  }

  public offAdminNotification(): void {
    this.socket?.off('admin_notification');
  }

  // Typing indicators with debugging
  public onUserTyping(callback: (data: { userId: string; typing: boolean }) => void): void {
    console.log('⌨️ Frontend: Registering user_typing listener');
    this.socket?.on('user_typing', (data) => {
      console.log('⌨️ Frontend: Received user_typing event:', data);
      callback(data);
    });
  }

  public offUserTyping(): void {
    console.log('🔇 Frontend: Removing user_typing listener');
    this.socket?.off('user_typing');
  }

  public emitTypingStart(recipientId: string): void {
    console.log('⌨️ Frontend: Emitting typing_start to:', recipientId);
    this.socket?.emit('typing_start', { recipientId });
  }

  public emitTypingStop(recipientId: string): void {
    console.log('⌨️ Frontend: Emitting typing_stop to:', recipientId);
    this.socket?.emit('typing_stop', { recipientId });
  }

  // Remove all listeners
  public removeAllListeners(): void {
    console.log('🔇 Frontend: Removing all WebSocket listeners');
    this.socket?.removeAllListeners();
  }

  // Get socket instance (for advanced usage)
  public getSocket(): Socket | null {
    return this.socket;
  }

  // 🆕 Debug methods
  public getConnectionInfo() {
    return {
      connected: this.isConnected(),
      socketId: this.socket?.id,
      transport: this.socket?.io.engine?.transport?.name,
      url: this.getWebSocketURL(),
      hasToken: !!this.token,
      connectionAttempts: this.connectionAttempts,
      pendingListeners: this.pendingListeners.length,
      environment: import.meta.env.MODE,
      envVars: Object.keys(import.meta.env).filter(key => key.startsWith('VITE_'))
    };
  }

  // Get pending listeners count for debugging
  public getPendingListenersCount(): number {
    return this.pendingListeners.length;
  }

  public debugConnection() {
    const info = this.getConnectionInfo();
    console.table(info);
    return info;
  }

  // 🤖 NEW: AI Pending Reply event listeners
  public onNewPendingReply(callback: (pendingReplyData: any) => void): void {
    console.log('🤖 Frontend: Registering new_pending_reply listener');
    
    const registerListener = () => {
      if (!this.socket) {
        console.error('❌ Cannot register new_pending_reply listener: Socket not available');
        return;
      }
      
      // Remove any existing listener to prevent duplicates
      this.socket.off('new_pending_reply');
      
      this.socket.on('new_pending_reply', (pendingReplyData) => {
        console.log('🤖 Frontend: Received new_pending_reply event:', {
          id: pendingReplyData.pendingReplyId,
          userId: pendingReplyData.userId,
          userName: pendingReplyData.userName,
          conversationId: pendingReplyData.conversationId,
          timestamp: new Date().toISOString()
        });
        callback(pendingReplyData);
      });
      console.log('✅ new_pending_reply listener registered successfully');
    };
    
    if (this.socket?.connected) {
      registerListener();
    } else {
      console.log('⏳ Socket not connected, queuing new_pending_reply listener registration');
      this.pendingListeners.push(registerListener);
    }
  }

  public offNewPendingReply(): void {
    console.log('🔇 Frontend: Removing new_pending_reply listener');
    this.socket?.off('new_pending_reply');
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
export default websocketService; 