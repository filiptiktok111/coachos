import React, { useState } from 'react';
import { PendingReply } from '../services/aiService';
import { Bot, Edit3, Check, X, Clock } from 'lucide-react';

interface PendingAIReplyProps {
  pendingReply: PendingReply;
  onApprove: (replyId: string, editedText?: string) => Promise<void>;
  onReject: (replyId: string) => Promise<void>;
  loading?: boolean;
}

const PendingAIReply: React.FC<PendingAIReplyProps> = ({
  pendingReply,
  onApprove,
  onReject,
  loading = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(pendingReply.originalAiText);
  const [actionLoading, setActionLoading] = useState<'approve' | 'reject' | null>(null);

  const handleApprove = async () => {
    try {
      setActionLoading('approve');
      const finalText = isEditing ? editedText.trim() : undefined;
      await onApprove(pendingReply._id, finalText);
      console.log('✅ PendingAIReply: Reply approved successfully');
    } catch (error) {
      console.error('❌ PendingAIReply: Error approving reply:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    try {
      setActionLoading('reject');
      await onReject(pendingReply._id);
      console.log('✅ PendingAIReply: Reply rejected successfully');
    } catch (error) {
      console.error('❌ PendingAIReply: Error rejecting reply:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const toggleEdit = () => {
    if (isEditing) {
      // Save the current text when stopping edit
      setIsEditing(false);
    } else {
      // Start editing
      setIsEditing(true);
    }
  };

  const resetEdit = () => {
    setEditedText(pendingReply.originalAiText);
    setIsEditing(false);
  };

  const isModified = editedText.trim() !== pendingReply.originalAiText.trim();

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-400 p-3 sm:p-4 my-2 rounded-r-lg shadow-sm">
      {/* Header - Mobile Responsive */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <Bot className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-800">AI Suggestion</span>
          </div>
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            <span>{new Date(pendingReply.createdAt).toLocaleTimeString()}</span>
          </div>
        </div>
        
        {/* Action Buttons - Mobile Responsive */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Edit Toggle Button */}
          <button
            onClick={toggleEdit}
            disabled={loading || actionLoading !== null}
            className={`p-1.5 rounded-full transition-colors ${
              isEditing 
                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
            title={isEditing ? 'Stop editing' : 'Edit suggestion'}
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          {/* Reset Button (only when editing and modified) */}
          {isEditing && isModified && (
            <button
              onClick={resetEdit}
              disabled={loading || actionLoading !== null}
              className="p-1.5 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Reset to original"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Approve Button - Mobile Responsive */}
          <button
            onClick={handleApprove}
            disabled={loading || actionLoading !== null || (isEditing && !editedText.trim())}
            className="flex items-center space-x-1 px-2 sm:px-3 py-1.5 bg-green-600 text-white text-xs sm:text-sm rounded-full hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-0 flex-shrink-0"
            title="Approve and send to user"
          >
            {actionLoading === 'approve' ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span className="hidden xs:inline sm:inline">Approve</span>
            <span className="xs:hidden sm:hidden">✓</span>
          </button>

          {/* Reject Button - Mobile Responsive */}
          <button
            onClick={handleReject}
            disabled={loading || actionLoading !== null}
            className="flex items-center space-x-1 px-2 sm:px-3 py-1.5 bg-red-600 text-white text-xs sm:text-sm rounded-full hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-0 flex-shrink-0"
            title="Reject suggestion"
          >
            {actionLoading === 'reject' ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <X className="w-3.5 h-3.5" />
            )}
            <span className="hidden xs:inline sm:inline">Reject</span>
            <span className="xs:hidden sm:hidden">✗</span>
          </button>
        </div>
      </div>

      {/* Original User Message Context */}
      <div className="mb-3 p-2 bg-gray-100 rounded text-sm">
        <div className="text-xs text-gray-500 mb-1">In response to:</div>
        <div className="text-gray-700 italic break-words">"{pendingReply.userMessage}"</div>
      </div>

      {/* AI Response Text */}
      <div className="space-y-2">
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full p-3 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm bg-white"
              rows={4}
              placeholder="Edit the AI suggestion..."
              disabled={loading || actionLoading !== null}
            />
            <div className="flex flex-col xs:flex-row xs:items-center xs:justify-between text-xs gap-1">
              <div className="text-gray-500">
                {isModified && (
                  <span className="text-blue-600">• Modified from original</span>
                )}
              </div>
              <div className="text-gray-400">
                {editedText.length} characters
              </div>
            </div>
          </div>
        ) : (
          <div className="text-gray-800 text-sm leading-relaxed bg-white p-3 rounded border break-words">
            {editedText}
          </div>
        )}
      </div>

      {/* Modified Indicator */}
      {!isEditing && isModified && (
        <div className="mt-2 text-xs text-blue-600 flex items-center space-x-1">
          <Edit3 className="w-3 h-3" />
          <span>Modified from original AI suggestion</span>
        </div>
      )}
    </div>
  );
};

export default PendingAIReply; 