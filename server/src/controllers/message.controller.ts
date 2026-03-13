import { Request, Response } from 'express';
import Message, { IMessage } from '../models/Message';
import User, { IUser } from '../models/User';
import mongoose from 'mongoose';
import WebSocketService from '../services/websocket.service';
import PendingReply, { IPendingReply } from '../models/PendingReply';
import { generateAgentReply } from '../services/agents.service';
import { sendPushNotification } from '../services/push.service';

/**
 * Send a message to another user
 */
export const sendMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { recipientId, content } = req.body;
    const sender = req.user as IUser;

    // Validate request data
    if (!recipientId || !content) {
      res.status(400).json({ message: 'Recipient ID and message content are required' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(recipientId)) {
      res.status(400).json({ message: 'Invalid recipient ID' });
      return;
    }

    // Check if recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      res.status(404).json({ message: 'Recipient not found' });
      return;
    }

    // Create new message
    const newMessage = new Message({
      sender: sender._id,
      recipient: recipientId,
      content,
      read: false,
    });

    await newMessage.save();

    // Populate sender info before sending response
    const populatedMessage = await Message.findById(newMessage._id)
      .populate('sender', 'name email role')
      .populate('recipient', 'name email role');

    // 🚀 ENHANCED: Emit WebSocket event to BOTH sender and recipient for real-time chat
    const webSocketService = req.app.get('webSocketService') as WebSocketService;
    if (webSocketService) {
      console.log(`🚀 WEBSOCKET: Emitting message to recipient: ${recipientId}`);
      console.log(`🚀 WEBSOCKET: Emitting message to sender: ${sender._id.toString()}`);
      console.log(`📤 MESSAGE DATA:`, JSON.stringify(populatedMessage, null, 2));

      // Send message to recipient first
      webSocketService.emitNewMessage(recipientId, populatedMessage);
      console.log(`✅ WEBSOCKET: Message emitted to recipient ${recipientId}`);

      // 🚀 ALSO send message to sender for real-time updates
      webSocketService.emitNewMessage(sender._id.toString(), populatedMessage);
      console.log(`✅ WEBSOCKET: Message emitted to sender ${sender._id.toString()}`);

      // Update contact lists for both users
      webSocketService.emitContactUpdate(recipientId);
      webSocketService.emitContactUpdate(sender._id.toString());
      console.log(`🔄 WEBSOCKET: Contact updates sent to both users`);

      // 📲 SEND PUSH NOTIFICATION to recipient
      try {
        await sendPushNotification(recipientId, {
          title: `New message from ${sender.name}`,
          body: content.length > 100 ? content.substring(0, 97) + '...' : content,
          data: {
            url: '/chat',
            senderId: sender._id,
            type: 'new_message'
          }
        });
      } catch (pushError) {
        console.error('Failed to send push notification for message:', pushError);
      }
    } else {
      console.error('❌ CRITICAL: WebSocket service not available!');
    }

    // 🤖 NEW: AI Response Generation (ONLY for AI group users)
    // This runs AFTER the message is successfully saved and sent
    if (sender.aiGroup === 'ai' && recipient.role === 'admin') {
      console.log(`🤖 AI: User ${sender._id} is in AI group, generating AI response...`);

      // Process AI response asynchronously to not delay the main response
      setImmediate(async () => {
        try {
          // Get conversation history for context
          const conversationHistory = await Message.find({
            $or: [
              { sender: sender._id, recipient: recipientId },
              { sender: recipientId, recipient: sender._id }
            ]
          })
            .sort({ createdAt: 1 })
            .populate('sender', 'name email role')
            .populate('recipient', 'name email role');

          // Generate AI reply
          const aiReplyText = await generateAgentReply(content, conversationHistory, sender._id.toString());

          // Create conversation ID (consistent identifier)
          const conversationId = [sender._id.toString(), recipientId].sort().join('-');

          // Save AI response as pending reply
          const pendingReply = new PendingReply({
            userId: sender._id,
            adminId: recipientId,
            conversationId,
            userMessage: content,
            originalAiText: aiReplyText,
            status: 'pending'
          });

          await pendingReply.save();

          console.log(`✅ AI: Pending reply created for user ${sender._id}`);

          // 🚀 NOTIFY: Emit WebSocket event to admin about new pending AI reply
          if (webSocketService) {
            webSocketService.emitNewPendingReply(recipientId, {
              pendingReplyId: pendingReply._id,
              conversationId,
              userId: sender._id.toString(),
              userMessage: content,
              aiReplyText,
              userName: sender.name
            });
            console.log(`📨 AI: Notified admin ${recipientId} about pending AI reply`);
          }

        } catch (aiError) {
          console.error('❌ AI: Error generating AI response:', aiError);
          // AI errors don't affect the main message flow
        }
      });
    } else if (sender.aiGroup === 'ai') {
      console.log(`🤖 AI: User ${sender._id} is in AI group but recipient is not admin - skipping AI response`);
    } else {
      console.log(`🤖 AI: User ${sender._id} is not in AI group (${sender.aiGroup}) - skipping AI response`);
    }

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get conversation with another user
 * For admin users: returns all messages between the target user and ANY admin
 * For regular users: returns messages between them and the specific user
 */
export const getConversation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const currentUser = req.user as IUser;

    // Validate user ID
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    let query;

    if (currentUser.role === 'admin') {
      // For admins: get all messages between this user and ANY admin
      // This ensures all admins see the full conversation history
      const allAdmins = await User.find({ role: 'admin' }, '_id');
      const adminIds = allAdmins.map(a => a._id);

      query = {
        $or: [
          { sender: { $in: adminIds }, recipient: userId },
          { sender: userId, recipient: { $in: adminIds } }
        ]
      };
      console.log(`👑 Admin getConversation: Querying messages between user ${userId} and ${adminIds.length} admin(s)`);
    } else {
      // For regular users: only their direct messages with the specified user
      query = {
        $or: [
          { sender: currentUser._id, recipient: userId },
          { sender: userId, recipient: currentUser._id }
        ]
      };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: 1 })
      .populate('sender', 'name email role')
      .populate('recipient', 'name email role');

    res.json(messages);
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Mark messages as read
 * For admin users: marks messages from the user to ANY admin as read
 */
export const markAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const currentUser = req.user as IUser;

    // Validate user ID
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    let filter;

    if (currentUser.role === 'admin') {
      // For admins: mark messages from this user to ANY admin as read
      const allAdmins = await User.find({ role: 'admin' }, '_id');
      const adminIds = allAdmins.map(a => a._id);

      filter = {
        sender: userId,
        recipient: { $in: adminIds },
        read: false
      };
    } else {
      filter = {
        sender: userId,
        recipient: currentUser._id,
        read: false
      };
    }

    const result = await Message.updateMany(filter, { read: true });

    // Emit WebSocket event to sender about messages being read
    const webSocketService = req.app.get('webSocketService') as WebSocketService;
    if (webSocketService && result.modifiedCount > 0) {
      webSocketService.emitMessageRead(userId, currentUser._id.toString());
    }

    res.json({
      message: 'Messages marked as read',
      count: result.modifiedCount
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get all chat contacts for a user
 * For admin users: returns ALL clients (users with role='user') so they can message anyone
 * For regular users: returns only users they've exchanged messages with
 */
export const getContacts = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUser = req.user as IUser;

    let contacts: any[] = [];

    // For admin users, return ALL clients so they can message anyone
    if (currentUser.role === 'admin') {
      console.log('👑 Admin user - returning all clients as contacts');

      // Get all users with role='user' (all clients)
      contacts = await User.find(
        { role: 'user' },
        'name email role aiGroup'
      );

      console.log(`📋 Found ${contacts.length} total clients for admin`);
    } else {
      // For non-admin users, only return users they've exchanged messages with
      const sentMessages = await Message.find({ sender: currentUser._id })
        .distinct('recipient');

      const receivedMessages = await Message.find({ recipient: currentUser._id })
        .distinct('sender');

      // Combine and deduplicate user IDs
      const contactIds = Array.from(new Set([...sentMessages, ...receivedMessages]));

      // Get user details
      contacts = await User.find(
        { _id: { $in: contactIds } },
        'name email role aiGroup'
      );
    }

    // Get unread message counts
    // For admins: count messages from each user to ANY admin that are unread
    let adminIds: mongoose.Types.ObjectId[] = [];
    if (currentUser.role === 'admin') {
      const allAdmins = await User.find({ role: 'admin' }, '_id');
      adminIds = allAdmins.map(a => a._id);
    }

    const unreadCounts = await Promise.all(
      contacts.map(async (contact) => {
        const unreadFilter = currentUser.role === 'admin'
          ? { sender: contact._id, recipient: { $in: adminIds }, read: false }
          : { sender: contact._id, recipient: currentUser._id, read: false };

        const count = await Message.countDocuments(unreadFilter);

        return {
          userId: contact._id,
          unreadCount: count
        };
      })
    );

    // Combine contact info with unread counts
    const contactsWithUnread = contacts.map(contact => {
      const unreadInfo = unreadCounts.find(item =>
        item.userId.toString() === contact._id.toString()
      );

      return {
        ...contact.toObject(),
        unreadCount: unreadInfo ? unreadInfo.unreadCount : 0
      };
    });

    // Sort contacts: those with unread messages first, then alphabetically by name
    contactsWithUnread.sort((a, b) => {
      if (a.unreadCount !== b.unreadCount) {
        return b.unreadCount - a.unreadCount; // Higher unread count first
      }
      return a.name.localeCompare(b.name); // Then alphabetically
    });

    res.json(contactsWithUnread);
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}; 