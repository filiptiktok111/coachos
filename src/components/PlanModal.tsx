import React, { useState, useEffect } from 'react';
import { X, FileText, Send, Edit2, Save, RefreshCw, Copy, Loader2, Video, Paperclip } from 'lucide-react';
import ExerciseVideosModal from './ExerciseVideosModal';
import { sendPlanFeedback, getUserPlanFeedback, getFreshPlanData } from '../services/authService';
import TemplateSelector from './TemplateSelector';
import { PlanTemplate } from '../data/templates';
import { usePlanData } from '../hooks/usePlanData';
import { PlanType } from '../types';

interface PlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
  onSave?: (content: string) => Promise<void>;
  readOnly?: boolean;
  userId?: string;
  isAdmin?: boolean;
  planType?: PlanType;
}

const PlanModal: React.FC<PlanModalProps> = ({
  isOpen,
  onClose,
  title,
  content: initialContent,
  onSave,
  readOnly = false,
  userId,
  isAdmin = false,
  planType
}) => {
  const [editedContent, setEditedContent] = useState(initialContent);
  const [userFeedback, setUserFeedback] = useState('');
  const [userSavedFeedback, setUserSavedFeedback] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [error, setError] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackReadOnly, setFeedbackReadOnly] = useState(false);
  const [refreshingPlan, setRefreshingPlan] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showExerciseVideos, setShowExerciseVideos] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [savedAttachments, setSavedAttachments] = useState<{ url: string; fileName: string; fileType: string }[]>([]);

  // 🚀 Smart caching: Use React Query for plan data when available
  const shouldUseCachedData = !isAdmin && !!planType && !!userId;
  const {
    data: cachedPlanContent,
    isLoading: isLoadingCached,
    error: cacheError
  } = usePlanData(userId || '', planType || 'workout', shouldUseCachedData);

  // Determine which content to use: cached (for users) or passed prop (for admins)
  const displayContent = shouldUseCachedData && cachedPlanContent
    ? cachedPlanContent
    : initialContent;

  useEffect(() => {
    setEditedContent(displayContent);
  }, [displayContent]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Load feedback when the modal opens or when plan type changes
  useEffect(() => {
    if (!isOpen || !userId || !planType) return;

    const loadUserFeedback = async () => {
      setFeedbackLoading(true);
      console.log(`Loading feedback for user ${userId} and plan type ${planType}`);

      try {
        const feedbackData = await getUserPlanFeedback(userId, planType);
        console.log('Received feedback data:', feedbackData);

        if (feedbackData && feedbackData.feedback) {
          const feedback = feedbackData.feedback;
          console.log('Setting feedback:', feedback);

          // For both admin and user views
          setUserSavedFeedback(feedback);
          setSavedAttachments(feedbackData.attachments || []);

          // For user view only
          if (!isAdmin) {
            setUserFeedback(feedback);
            setFeedbackReadOnly(true);
          }
        } else {
          console.log('No feedback found');
          // Clear the feedback if none exists
          if (!isAdmin) {
            setUserFeedback('');
          }
          setUserSavedFeedback('');
          setSavedAttachments([]);
          setFeedbackReadOnly(false);
        }
      } catch (err) {
        console.error('Failed to load user feedback:', err);
      } finally {
        setFeedbackLoading(false);
      }
    };

    loadUserFeedback();
  }, [isAdmin, userId, planType, isOpen]); // Add isOpen dependency to refresh when modal reopens

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!onSave) return;

    try {
      setIsSaving(true);
      await onSave(editedContent);
      onClose();
    } catch (error) {
      console.error('Failed to save plan:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveFeedback = async () => {
    if (!userFeedback.trim() || !userId || !planType) return;

    try {
      setSendingFeedback(true);
      setError('');

      console.log(`Saving feedback for ${userId}, ${planType}: ${userFeedback}`);
      await sendPlanFeedback(userId, planType, userFeedback, selectedFile || undefined);

      // Update the saved feedback reference to match what was just sent
      setUserSavedFeedback(userFeedback);
      setSelectedFile(null);

      // Set feedback to read-only mode after saving
      setFeedbackReadOnly(true);
      setFeedbackSent(true);

      // Reset feedback sent message after 3 seconds
      setTimeout(() => {
        setFeedbackSent(false);
      }, 3000);
    } catch (err) {
      console.error('Failed to send feedback:', err);
      setError('Failed to send feedback. Please try again.');
    } finally {
      setSendingFeedback(false);
    }
  };

  const handleEditFeedback = () => {
    setFeedbackReadOnly(false);
  };

  const handleTemplateSelect = (template: PlanTemplate) => {
    setEditedContent(template.content);
    setShowTemplateSelector(false);
  };

  // Show loading state for cached data
  if (shouldUseCachedData && isLoadingCached) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl w-full max-w-4xl mx-4 p-6 shadow-xl">
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mr-3"></div>
            <span className="text-gray-600">Loading plan data...</span>
          </div>
        </div>
      </div>
    );
  }

  // Show error state for cached data
  if (shouldUseCachedData && cacheError) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl w-full max-w-4xl mx-4 p-6 shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="text-center py-8 text-red-600">
            <p>Failed to load plan data. Please try again.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className={`bg-white rounded-xl shadow-xl w-full overflow-auto transform transition-all duration-300 ease-in-out ${isExpanded
        ? 'max-w-[100vw] max-h-[100vh] sm:max-w-[95vw] sm:max-h-[95vh]'
        : 'max-w-4xl max-h-[90vh]'
        }`}>
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
          <div className="flex items-center pr-2 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-8 h-8 rounded-lg flex items-center justify-center mr-2 sm:mr-3 flex-shrink-0">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
              {isAdmin ? `${title} - ${userId}` : title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100 flex-shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Left side: Admin/Coach content */}
          <div className="p-4 sm:p-6 md:w-1/2 md:border-r border-gray-200">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-medium text-gray-900">
                  {isAdmin ? "Plan Content" : "Coach's Plan"}
                </h3>
                {readOnly && !isAdmin && planType === 'workout' && (
                  <button
                    onClick={() => setShowExerciseVideos(true)}
                    className="flex items-center px-2.5 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-md hover:bg-purple-100 transition-colors"
                  >
                    <Video className="h-3 w-3 mr-1" />
                    Videos
                  </button>
                )}
              </div>
              {!readOnly && isAdmin && planType && ['workout', 'meal', 'supplement'].includes(planType) && (
                <button
                  onClick={() => setShowTemplateSelector(true)}
                  className="flex items-center px-3 py-2 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Create from Template
                </button>
              )}
            </div>
            <div className="relative">
              {refreshingPlan && (
                <div className="absolute top-2 right-2 z-10">
                  <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500"></div>
                </div>
              )}
              <textarea
                value={isAdmin ? editedContent : displayContent}
                onChange={(e) => setEditedContent(e.target.value)}
                readOnly={readOnly}
                onFocus={() => setIsExpanded(true)}
                onBlur={() => setIsExpanded(false)}
                className={`w-full p-3 sm:p-4 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-gray-700 text-sm sm:text-base transition-all duration-300 ease-in-out ${readOnly ? 'bg-gray-50' : 'bg-white'
                  } ${isExpanded ? 'h-[50vh] sm:h-[60vh]' : 'h-32 sm:h-64'
                  }`}
                placeholder={`Enter ${title.toLowerCase()} details...`}
              />
            </div>

            {readOnly && !isAdmin && (
              <div className="mt-3 sm:mt-4 bg-blue-50 text-blue-700 p-2 sm:p-3 rounded-lg text-xs sm:text-sm flex items-start">
                <div className="mr-2">💡</div>
                <div>
                  This plan has been customized specifically for you by your coach. Follow it carefully for optimal results.
                  {refreshingPlan && <span className="italic ml-1">Updating latest content...</span>}
                </div>
              </div>
            )}
          </div>

          {/* Right side: User feedback/notes */}
          {(readOnly || isAdmin) && userId && (
            <div className="p-4 sm:p-6 md:w-1/2 border-t md:border-t-0 border-gray-200">
              <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2 sm:mb-3">
                {isAdmin ? "User Feedback" : "Your Notes & Feedback"}
              </h3>

              {isAdmin ? (
                <>
                  {feedbackLoading ? (
                    <div className="flex justify-center items-center h-32 sm:h-64">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                    </div>
                  ) : userSavedFeedback ? (
                    <div>
                      <div className="w-full h-32 sm:h-64 p-3 sm:p-4 border border-gray-300 rounded-lg bg-gray-50 overflow-y-auto whitespace-pre-wrap text-sm sm:text-base">
                        {userSavedFeedback}
                      </div>
                      {/* Admin: Show attached files */}
                      {savedAttachments.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {savedAttachments.map((att, idx) => (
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
                  ) : (
                    <div className="flex items-center justify-center h-32 sm:h-64 text-gray-500 border border-gray-200 rounded-lg bg-gray-50 text-sm">
                      No feedback from this user yet
                    </div>
                  )}
                </>
              ) : (
                <>
                  <textarea
                    value={userFeedback}
                    onChange={(e) => setUserFeedback(e.target.value)}
                    readOnly={feedbackReadOnly}
                    className={`w-full h-32 sm:h-52 p-3 sm:p-4 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-gray-700 text-sm sm:text-base ${feedbackReadOnly ? 'bg-gray-50' : 'bg-white'
                      }`}
                    placeholder={`Enter your notes or feedback on this ${title.toLowerCase()}...`}
                  />

                  {/* File attachment section (visible when editing) */}
                  {!feedbackReadOnly && (
                    <div className="mt-2">
                      <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600 hover:text-blue-600 transition-colors">
                        <Paperclip className="h-4 w-4" />
                        <span>{selectedFile ? 'Change file' : 'Attach a file'}</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (file.size > 5 * 1024 * 1024) {
                                setError('File size must be under 5MB');
                                return;
                              }
                              setSelectedFile(file);
                              setError('');
                            }
                          }}
                        />
                      </label>
                      {selectedFile && (
                        <div className="mt-1 flex items-center gap-2 text-sm bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg">
                          <Paperclip className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="truncate">{selectedFile.name}</span>
                          <button
                            onClick={() => setSelectedFile(null)}
                            className="ml-auto flex-shrink-0 text-blue-500 hover:text-red-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Show saved attachments in read-only mode */}
                  {feedbackReadOnly && savedAttachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {savedAttachments.map((att, idx) => (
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

                  {error && (
                    <div className="mt-3 sm:mt-4 bg-red-50 text-red-700 p-2 sm:p-3 rounded-lg text-xs sm:text-sm">
                      {error}
                    </div>
                  )}

                  {feedbackSent && (
                    <div className="mt-3 sm:mt-4 bg-green-50 text-green-700 p-2 sm:p-3 rounded-lg text-xs sm:text-sm flex items-start">
                      <div className="mr-2">✅</div>
                      <div>
                        Your feedback has been saved and sent to your coach.
                      </div>
                    </div>
                  )}

                  <div className="mt-3 sm:mt-4 flex justify-end space-x-2">
                    {feedbackReadOnly ? (
                      <button
                        onClick={handleEditFeedback}
                        className="flex items-center px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-gradient-to-r from-amber-500 to-amber-600 rounded-md hover:opacity-90 transition-colors"
                      >
                        <Edit2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                        Edit Feedback
                      </button>
                    ) : (
                      <button
                        onClick={handleSaveFeedback}
                        disabled={!userFeedback.trim() || sendingFeedback}
                        className="flex items-center px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-md hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Save className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                        {sendingFeedback ? 'Saving...' : 'Save Feedback'}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-200 flex justify-end gap-2 sticky bottom-0 bg-white z-10">
          <button
            onClick={onClose}
            className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            {readOnly ? 'Close' : 'Cancel'}
          </button>
          {!readOnly && (
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-md hover:opacity-90 transition-colors"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  Save Changes
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Template Selector Modal */}
      <TemplateSelector
        isOpen={showTemplateSelector}
        onClose={() => setShowTemplateSelector(false)}
        planType={planType as 'workout' | 'meal' | 'supplement'}
        onSelectTemplate={handleTemplateSelect}
      />

      {/* Exercise Videos Modal */}
      <ExerciseVideosModal
        isOpen={showExerciseVideos}
        onClose={() => setShowExerciseVideos(false)}
      />
    </div>
  );
};

export default PlanModal;