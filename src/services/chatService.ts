import api from './api';
import { Message, ChatContact } from '../types';

/**
 * Get all chat contacts
 */
export const getChatContacts = async (): Promise<ChatContact[]> => {
  try {
    console.log('Fetching chat contacts');
    const response = await api.get('/api/messages/contacts');
    console.log('Received chat contacts:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Get chat contacts error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get chat contacts');
  }
};

/**
 * Get conversation with another user
 */
export const getConversation = async (userId: string): Promise<Message[]> => {
  try {
    console.log('Fetching conversation with user:', userId);
    const response = await api.get(`/api/messages/${userId}`);
    console.log('Received messages:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Get conversation error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get conversation');
  }
};

/**
 * Send a message to another user
 */
export const sendMessage = async (recipientId: string, content: string): Promise<Message> => {
  try {
    console.log('Sending message to user:', recipientId);
    const response = await api.post('/api/messages', { recipientId, content });
    console.log('Message sent:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Send message error:', error);
    throw new Error(error.response?.data?.message || 'Failed to send message');
  }
};

/**
 * Mark messages from a user as read
 */
export const markMessagesAsRead = async (userId: string): Promise<void> => {
  try {
    console.log('Marking messages from user as read:', userId);
    await api.put(`/api/messages/${userId}/read`);
    console.log('Messages marked as read');
  } catch (error: any) {
    console.error('Mark messages as read error:', error);
    throw new Error(error.response?.data?.message || 'Failed to mark messages as read');
  }
}; 