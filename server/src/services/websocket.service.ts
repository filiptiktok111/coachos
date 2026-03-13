import { Server, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/User';

interface AuthenticatedSocket extends Socket {
  user?: IUser;
}

class WebSocketService {
  private io: Server;
  private userSockets = new Map<string, string>(); // userId -> socketId mapping

  constructor(httpServer: HTTPServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: [
          // Local development
          'http://localhost:5173',
          'http://localhost:5174',
          'http://localhost:5175',
          'http://localhost:5176',
          'http://localhost:5177',
          // Production URLs - Your specific Vercel deployment
          'https://fitness-tracker-zeta-six.vercel.app',
          // Fallback patterns for other deployments
          'https://fitness-tracker-five.vercel.app',
          'https://fitness-tracker-filiptiktok111.vercel.app',
          'https://fitness-tracker-q8ehbbv2w-filiptiktok111s-projects.vercel.app',
          'https://fitness-tracker-*.vercel.app',
          'https://*.vercel.app',
          // Custom domain
          'https://newclient.com',
          'https://newclient.com'
        ],
        credentials: true,
        methods: ['GET', 'POST']
      },
      path: '/socket.io'
    });

    this.setupMiddleware();
    this.setupEventHandlers();
  }

  private setupMiddleware() {
    // Authentication middleware
    this.io.use(async (socket: any, next: any) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

        if (!token) {
          console.error('🚫 WebSocket: No authentication token provided');
          return next(new Error('Authentication token required'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };

        // Fetch user from database to get complete user info including role
        const user = await User.findById(decoded.id);

        if (!user) {
          console.error('🚫 WebSocket: User not found for ID:', decoded.id);
          return next(new Error('User not found'));
        }

        socket.user = user;

        console.log(`🔐 WebSocket: Authentication successful for user: ${user._id} (${user.role})`);
        next();
      } catch (error) {
        console.error('🚫 WebSocket authentication error:', error);
        next(new Error('Invalid authentication token'));
      }
    });
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      const userId = socket.user?._id?.toString();
      console.log(`🔗 WebSocket: User ${userId} connected with socket ${socket.id}`);

      if (userId) {
        // Store user-socket mapping
        this.userSockets.set(userId, socket.id);
        console.log(`👤 WebSocket: Mapped user ${userId} to socket ${socket.id}`);

        // Join user to their personal room for notifications
        socket.join(`user_${userId}`);
        console.log(`🏠 WebSocket: User ${userId} joined room: user_${userId}`);

        // Join admin users to admin room
        if (socket.user?.role === 'admin') {
          socket.join('admin_room');
          console.log(`👑 WebSocket: Admin user ${userId} joined admin_room`);
        }

        // Log current room membership
        console.log(`📋 WebSocket: User ${userId} is in rooms:`, Array.from(socket.rooms));
      }

      // Handle test messages for debugging
      socket.on('test_message', (data: { content: string }) => {
        console.log(`🧪 Test message received from ${userId}:`, data.content);
        socket.emit('test_response', {
          message: `Echo: ${data.content}`,
          userId: userId,
          timestamp: new Date().toISOString()
        });
      });

      // Handle user typing indicators
      socket.on('typing_start', (data: { recipientId: string }) => {
        console.log(`⌨️ WebSocket: User ${userId} started typing to ${data.recipientId}`);
        const recipientSocketId = this.userSockets.get(data.recipientId);
        if (recipientSocketId) {
          socket.to(recipientSocketId).emit('user_typing', {
            userId: userId,
            typing: true
          });
          console.log(`✅ WebSocket: Typing indicator sent to ${data.recipientId}`);
        } else {
          console.log(`⚠️ WebSocket: Recipient ${data.recipientId} not online`);
        }
      });

      socket.on('typing_stop', (data: { recipientId: string }) => {
        console.log(`⌨️ WebSocket: User ${userId} stopped typing to ${data.recipientId}`);
        const recipientSocketId = this.userSockets.get(data.recipientId);
        if (recipientSocketId) {
          socket.to(recipientSocketId).emit('user_typing', {
            userId: userId,
            typing: false
          });
          console.log(`✅ WebSocket: Typing stop sent to ${data.recipientId}`);
        }
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`🔌 WebSocket: User ${userId} disconnected`);
        if (userId) {
          this.userSockets.delete(userId);
          console.log(`🗑️ WebSocket: Removed user ${userId} from socket mapping`);
        }
      });
    });
  }

  // 🚀 ENHANCED: Emit new message to specific user with better logging
  public emitNewMessage(recipientId: string, message: any) {
    const room = `user_${recipientId}`;
    console.log(`📤 WebSocket: Emitting new_message to room: ${room}`);
    console.log(`📋 WebSocket: Message content:`, {
      id: message._id,
      sender: message.sender?.name,
      content: message.content?.substring(0, 50) + '...'
    });

    // Get current clients in the room
    const clientsInRoom = this.io.sockets.adapter.rooms.get(room);
    console.log(`👥 WebSocket: Clients in room ${room}:`, clientsInRoom?.size || 0);

    if (clientsInRoom && clientsInRoom.size > 0) {
      this.io.to(room).emit('new_message', message);
      console.log(`✅ WebSocket: Message emitted to ${clientsInRoom.size} client(s) in room ${room}`);
    } else {
      console.log(`⚠️ WebSocket: No clients in room ${room}, recipient may be offline`);
    }
  }

  // Emit message read status update
  public emitMessageRead(senderId: string, recipientId: string) {
    const room = `user_${senderId}`;
    console.log(`📖 WebSocket: Emitting messages_read to room: ${room}`);
    this.io.to(room).emit('messages_read', { recipientId });
    console.log(`✅ WebSocket: Message read status emitted to ${room}`);
  }

  // �� ENHANCED: Emit new notification to specific user with better logging
  public emitNewNotification(userId: string, notification: any) {
    const room = `user_${userId}`;
    console.log(`🔔 WebSocket: Emitting new_notification to room: ${room}`);
    console.log(`📋 WebSocket: Notification details:`, {
      id: notification._id,
      type: notification.type,
      planType: notification.planType,
      message: notification.message?.substring(0, 100)
    });

    // Get current clients in the room
    const clientsInRoom = this.io.sockets.adapter.rooms.get(room);
    console.log(`👥 WebSocket: Clients in room ${room}:`, clientsInRoom?.size || 0);

    if (clientsInRoom && clientsInRoom.size > 0) {
      this.io.to(room).emit('new_notification', notification);
      console.log(`✅ WebSocket: new_notification emitted to ${clientsInRoom.size} client(s) in room ${room}`);
    } else {
      console.log(`⚠️ WebSocket: No clients in room ${room}, user may be offline`);
      // Still emit in case of race conditions
      this.io.to(room).emit('new_notification', notification);
    }
  }

  // 🚀 ENHANCED: Emit notification count update with better logging
  public emitNotificationCountUpdate(userId: string, counts: any) {
    const room = `user_${userId}`;
    console.log(`🔢 WebSocket: Emitting notification_count_update to room: ${room}`);
    console.log(`📊 WebSocket: Count details:`, counts);

    // Get current clients in the room
    const clientsInRoom = this.io.sockets.adapter.rooms.get(room);
    console.log(`👥 WebSocket: Clients in room ${room}:`, clientsInRoom?.size || 0);

    if (clientsInRoom && clientsInRoom.size > 0) {
      this.io.to(room).emit('notification_count_update', counts);
      console.log(`✅ WebSocket: notification_count_update emitted to ${clientsInRoom.size} client(s) in room ${room}`);
    } else {
      console.log(`⚠️ WebSocket: No clients in room ${room}, user may be offline`);
      // Still emit in case of race conditions
      this.io.to(room).emit('notification_count_update', counts);
    }
  }

  // Emit new notification to all admin users
  public emitAdminNotification(notification: any) {
    console.log(`👑 WebSocket: Emitting admin_notification to admin_room`);
    this.io.to('admin_room').emit('admin_notification', notification);
    console.log(`✅ WebSocket: Admin notification emitted`);
  }

  // Emit contact list update to specific user
  public emitContactUpdate(userId: string) {
    const room = `user_${userId}`;
    console.log(`📇 WebSocket: Emitting contact_update to room: ${room}`);
    this.io.to(room).emit('contact_update');
    console.log(`✅ WebSocket: Contact update emitted to ${room}`);
  }

  // 🤖 NEW: Emit new pending AI reply to admin for approval
  public emitNewPendingReply(adminId: string, pendingReplyData: any) {
    const room = `user_${adminId}`;
    console.log(`🤖 WebSocket: Emitting new_pending_reply to admin room: ${room}`);
    console.log(`📋 WebSocket: Pending reply details:`, {
      id: pendingReplyData.pendingReplyId,
      userId: pendingReplyData.userId,
      userName: pendingReplyData.userName,
      message: pendingReplyData.userMessage?.substring(0, 50) + '...'
    });

    // Get current clients in the room
    const clientsInRoom = this.io.sockets.adapter.rooms.get(room);
    console.log(`👥 WebSocket: Clients in admin room ${room}:`, clientsInRoom?.size || 0);

    if (clientsInRoom && clientsInRoom.size > 0) {
      this.io.to(room).emit('new_pending_reply', pendingReplyData);
      console.log(`✅ WebSocket: new_pending_reply emitted to ${clientsInRoom.size} admin client(s) in room ${room}`);
    } else {
      console.log(`⚠️ WebSocket: No admin clients in room ${room}, admin may be offline`);
      // Still emit in case of race conditions
      this.io.to(room).emit('new_pending_reply', pendingReplyData);
    }
  }

  // Get the Socket.IO instance
  public getIO(): Server {
    return this.io;
  }

  // Check if user is online
  public isUserOnline(userId: string): boolean {
    const isOnline = this.userSockets.has(userId);
    console.log(`🟢 WebSocket: User ${userId} online status: ${isOnline}`);
    return isOnline;
  }

  // Get online users count
  public getOnlineUsersCount(): number {
    const count = this.userSockets.size;
    console.log(`📊 WebSocket: Total online users: ${count}`);
    return count;
  }

  // 🆕 DEBUG: Get room information
  public getRoomInfo(roomName: string) {
    const room = this.io.sockets.adapter.rooms.get(roomName);
    console.log(`🏠 WebSocket: Room ${roomName} has ${room?.size || 0} clients`);
    return {
      name: roomName,
      clientCount: room?.size || 0,
      clients: room ? Array.from(room) : []
    };
  }

  // 🆕 DEBUG: List all rooms
  public listAllRooms() {
    const rooms = Array.from(this.io.sockets.adapter.rooms.keys());
    console.log(`🏠 WebSocket: All rooms:`, rooms);
    return rooms;
  }
}

export default WebSocketService;