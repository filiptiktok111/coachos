import api from './api';

export interface PendingReply {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  adminId: {
    _id: string;
    name: string;
    email: string;
  };
  conversationId: string;
  userMessage: string;
  originalAiText: string;
  editedText?: string;
  finalText?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedAt?: string;
  rejectedAt?: string;
}

/**
 * Get pending AI replies for a specific conversation
 */
export const getPendingReplies = async (conversationId: string): Promise<PendingReply[]> => {
  try {
    console.log('🤖 AI Service: Fetching pending replies for conversation:', conversationId);
    const response = await api.get(`/api/ai/pending-replies?conversationId=${conversationId}`);
    console.log('📊 AI Service: Received pending replies:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('❌ AI Service: Error fetching pending replies:', error);
    throw new Error(error.response?.data?.message || 'Failed to fetch pending replies');
  }
};

/**
 * Approve an AI reply and send it as a real message
 */
export const approveReply = async (replyId: string, editedText?: string): Promise<any> => {
  try {
    console.log('✅ AI Service: Approving reply:', replyId, 'with edited text:', editedText?.substring(0, 50));
    const response = await api.post('/api/ai/approve', { 
      replyId, 
      editedText: editedText?.trim() || undefined 
    });
    console.log('✅ AI Service: Reply approved successfully:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('❌ AI Service: Error approving reply:', error);
    throw new Error(error.response?.data?.message || 'Failed to approve reply');
  }
};

/**
 * Reject an AI reply
 */
export const rejectReply = async (replyId: string): Promise<any> => {
  try {
    console.log('❌ AI Service: Rejecting reply:', replyId);
    const response = await api.post('/api/ai/reject', { replyId });
    console.log('✅ AI Service: Reply rejected successfully:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('❌ AI Service: Error rejecting reply:', error);
    throw new Error(error.response?.data?.message || 'Failed to reject reply');
  }
}; 