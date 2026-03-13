import React, { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { Calendar, Scale, Camera, X, AlertCircle, Clock, ZoomIn, History, MessageSquare, Send, Paperclip } from 'lucide-react';
import { UserMeasurements, ProgressPhotos } from '../types';
import photoService, { PhotoUploadData } from '../services/photoService';
import { useAuth } from '../context/AuthContext';
import { sendProgressFeedback, getUserProgressFeedback } from '../services/authService';

interface ProgressTrackerProps {
  measurements?: UserMeasurements[];
  progressPhotos?: ProgressPhotos[];
  onAddMeasurements: (measurements: UserMeasurements) => void;
  onAddPhotos: (photos: ProgressPhotos) => void;
  readOnly?: boolean;
  userId?: string; // For admin viewing other users' progress
}

// 🚀 OPTIMIZED: Memoized modal to prevent unnecessary re-renders
const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = memo(({ isOpen, onClose, title, children }) => {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-50 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="min-h-full flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[85vh] flex flex-col transform transition-all">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center flex-shrink-0">
            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-6 overflow-y-auto flex-1 min-h-0">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
});

// 🚀 OPTIMIZED: Memoized image modal with lazy loading
const ImageModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  title: string;
}> = memo(({ isOpen, onClose, imageUrl, title }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
      <div className="relative max-w-4xl max-h-[90vh] w-full">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white hover:text-gray-300 z-10 bg-black bg-opacity-50 rounded-full p-2"
        >
          <X className="h-6 w-6" />
        </button>
        <img
          src={imageUrl}
          alt={title}
          loading="lazy"
          className="w-full h-full object-contain rounded-lg"
          style={{ transform: 'translateZ(0)' }}
        />
        <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 text-white px-4 py-2 rounded-lg">
          {title}
        </div>
      </div>
    </div>
  );
});

const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  measurements = [],
  progressPhotos = [],
  onAddMeasurements,
  onAddPhotos,
  readOnly = false,
  userId,
}) => {
  const { user } = useAuth();
  const [showMeasurementsForm, setShowMeasurementsForm] = useState(false);
  const [showPhotosForm, setShowPhotosForm] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ url: string; title: string } | null>(null);
  const [showAllMeasurements, setShowAllMeasurements] = useState(false);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [daysUntilNextUpdate, setDaysUntilNextUpdate] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Progress feedback states
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [progressFeedback, setProgressFeedback] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [userProgressFeedback, setUserProgressFeedback] = useState<any[]>([]);
  const [showAllFeedback, setShowAllFeedback] = useState(false);
  const [feedbackFile, setFeedbackFile] = useState<File | null>(null);

  const [newMeasurements, setNewMeasurements] = useState({
    weight: '',
    chest: '',
    biceps: '',
    waist: '',
  });

  // Updated photo state to store File objects instead of base64 strings
  const [photoFiles, setPhotoFiles] = useState<{
    frontView: File | null;
    sideView: File | null;
    backView: File | null;
  }>({
    frontView: null,
    sideView: null,
    backView: null,
  });

  // Photo preview URLs (for display only)
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<{
    frontView: string;
    sideView: string;
    backView: string;
  }>({
    frontView: '',
    sideView: '',
    backView: '',
  });

  // 🚀 OPTIMIZED: Memoized callback to prevent recreation on every render
  const loadProgressFeedback = useCallback(async () => {
    // Use provided userId (for admin viewing) or current user ID
    const targetUserId = userId || user?.id;
    if (!targetUserId) return;

    try {
      const feedback = await getUserProgressFeedback(targetUserId);
      setUserProgressFeedback(feedback);
    } catch (error) {
      console.error('Failed to load progress feedback:', error);
    }
  }, [userId, user?.id]);

  // 🚀 OPTIMIZED: Memoized reminder calculations to prevent expensive recalculations
  const { lastUpdateDate, daysSinceUpdate, nextUpdate } = useMemo(() => {
    const lastMeasurement = measurements[measurements.length - 1];
    const lastPhoto = progressPhotos[progressPhotos.length - 1];

    if (!lastMeasurement && !lastPhoto) {
      return { lastUpdateDate: null, daysSinceUpdate: 0, nextUpdate: 0 };
    }

    const lastUpdateDate = lastMeasurement && lastPhoto
      ? new Date(Math.max(new Date(lastMeasurement.date).getTime(), new Date(lastPhoto.date).getTime()))
      : lastMeasurement
        ? new Date(lastMeasurement.date)
        : new Date(lastPhoto!.date);

    const daysSinceUpdate = Math.floor((Date.now() - lastUpdateDate.getTime()) / (1000 * 60 * 60 * 24));
    const nextUpdate = 7 - daysSinceUpdate;

    return { lastUpdateDate, daysSinceUpdate, nextUpdate };
  }, [measurements, progressPhotos]);

  // Check for update reminders and load feedback
  useEffect(() => {
    // Load progress feedback for the target user (current user or admin viewing another user)
    loadProgressFeedback();

    // Only show reminders and calculate update dates for the current user (not in readOnly mode)
    if (!user || readOnly) return;

    // Use memoized calculations
    setDaysUntilNextUpdate(nextUpdate);
    setShowReminder(nextUpdate <= 0 || !lastUpdateDate);
  }, [user, readOnly, loadProgressFeedback, nextUpdate, lastUpdateDate]);

  // 🚀 OPTIMIZED: Memoized event handler
  const handleMeasurementsSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    onAddMeasurements({
      date: new Date().toISOString(),
      weight: Number(newMeasurements.weight),
      chest: Number(newMeasurements.chest),
      biceps: Number(newMeasurements.biceps),
      waist: Number(newMeasurements.waist),
    });
    setShowMeasurementsForm(false);
    setNewMeasurements({ weight: '', chest: '', biceps: '', waist: '' });
    setShowReminder(false);
  }, [newMeasurements, onAddMeasurements]);

  // Updated photo submit handler to use Cloudinary
  const handlePhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.id) {
      console.error('No user ID found');
      return;
    }

    if (!photoFiles.frontView || !photoFiles.sideView || !photoFiles.backView) {
      console.error('All photo files are required');
      return;
    }

    try {
      setIsUploading(true);

      console.log('🚀 Uploading photos to Cloudinary...');

      // Upload to Cloudinary via our backend
      const result = await photoService.uploadProgressPhotos(user.id, {
        frontView: photoFiles.frontView,
        sideView: photoFiles.sideView,
        backView: photoFiles.backView,
      });

      console.log('✅ Photos uploaded successfully:', result);

      // Call the parent callback with Cloudinary URLs
      onAddPhotos({
        date: result.photos.date,
        frontView: result.photos.frontView,
        sideView: result.photos.sideView,
        backView: result.photos.backView,
      });

      // Reset form
      setShowPhotosForm(false);
      setPhotoFiles({ frontView: null, sideView: null, backView: null });
      setPhotoPreviewUrls({ frontView: '', sideView: '', backView: '' });

    } catch (error) {
      console.error('❌ Photo upload failed:', error);
      alert('Failed to upload photos. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // Handle progress feedback submission
  const handleProgressFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || !progressFeedback.trim()) return;

    setFeedbackSubmitting(true);
    setFeedbackError(null);
    setFeedbackSuccess(false);

    try {
      await sendProgressFeedback(user.id, progressFeedback.trim(), feedbackFile || undefined);

      // Success
      setFeedbackSuccess(true);
      setProgressFeedback('');
      setFeedbackFile(null);

      // Reload feedback to show the new submission
      await loadProgressFeedback();

      // Hide form after a delay
      setTimeout(() => {
        setShowFeedbackForm(false);
        setFeedbackSuccess(false);
      }, 2000);

    } catch (error: any) {
      setFeedbackError(error.message || 'Failed to submit feedback');
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  // Updated photo change handler
  const handlePhotoChange = (view: keyof typeof photoFiles) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Store the File object (not base64)
      setPhotoFiles(prev => ({
        ...prev,
        [view]: file,
      }));

      // Create preview URL for display
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreviewUrls(prev => ({
          ...prev,
          [view]: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageClick = (imageUrl: string, title: string) => {
    // Use high-resolution version for modal display
    const highResUrl = photoService.getResponsiveUrl(imageUrl, 'large');
    setSelectedImage({ url: highResUrl, title });
  };

  // Get measurements to display (latest 2 or all based on state)
  const displayedMeasurements = showAllMeasurements
    ? measurements
    : measurements.slice(-2);

  // Get photos to display (latest 2 or all based on state)
  const displayedPhotos = showAllPhotos
    ? progressPhotos
    : progressPhotos.slice(-2);

  return (
    <div className="space-y-6">
      {showReminder && !readOnly && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
          <div className="bg-blue-100 rounded-full p-1 mt-0.5">
            <AlertCircle className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h4 className="font-semibold text-blue-900">Time to update your progress!</h4>
            <p className="text-sm text-blue-700 mt-1">
              Regular tracking helps you stay motivated and see your improvements over time.
            </p>
            <button
              onClick={() => setShowMeasurementsForm(true)}
              className="mt-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              Update Now
            </button>
          </div>
        </div>
      )}

      {!showReminder && !readOnly && daysUntilNextUpdate > 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex items-start gap-3">
          <div className="bg-gray-200 rounded-full p-1 mt-0.5">
            <Clock className="h-5 w-5 text-gray-700" />
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">Next update in {daysUntilNextUpdate} days</h4>
            <p className="text-sm text-gray-600 mt-1">
              Keep up the good work! Your next progress update is scheduled soon.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Scale className="h-5 w-5 mr-2 text-blue-500" />
            Measurements History
          </h3>
          <div className="flex gap-2">
            {measurements.length > 2 && (
              <button
                onClick={() => setShowAllMeasurements(!showAllMeasurements)}
                className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-gray-100 border border-gray-200 rounded-md hover:bg-gray-200 transition-colors"
              >
                <History className="h-4 w-4 mr-1" />
                {showAllMeasurements ? 'Show Recent' : 'History'}
              </button>
            )}
            {!readOnly && (
              <button
                onClick={() => setShowMeasurementsForm(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-md hover:opacity-90 transition-colors"
              >
                Add New
              </button>
            )}
          </div>
        </div>

        {!showAllMeasurements && measurements.length > 2 && (
          <div className="mb-3 text-sm text-gray-500 flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            Showing last 2 measurements. Click "History" to see all {measurements.length} entries.
          </div>
        )}

        <div className="space-y-2">
          {displayedMeasurements.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              No measurement records yet
            </div>
          ) : (
            displayedMeasurements.map((m, index) => (
              <div
                key={index}
                className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center mb-2">
                  <Calendar className="h-4 w-4 mr-2 text-blue-500" />
                  <span className="text-sm text-gray-600">
                    {new Date(m.date).toLocaleDateString()}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:flex md:flex-row gap-2 text-sm font-medium">
                  <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-center">{m.weight}kg</span>
                  <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-center">{m.chest}cm chest</span>
                  <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded text-center">{m.biceps}cm biceps</span>
                  <span className="bg-green-50 text-green-700 px-2 py-1 rounded text-center">{m.waist}cm waist</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Camera className="h-5 w-5 mr-2 text-blue-500" />
            Progress Photos
          </h3>
          <div className="flex gap-2">
            {progressPhotos.length > 2 && (
              <button
                onClick={() => setShowAllPhotos(!showAllPhotos)}
                className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-gray-100 border border-gray-200 rounded-md hover:bg-gray-200 transition-colors"
              >
                <History className="h-4 w-4 mr-1" />
                {showAllPhotos ? 'Show Recent' : 'History'}
              </button>
            )}
            {!readOnly && (
              <button
                onClick={() => setShowPhotosForm(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-md hover:opacity-90 transition-colors"
              >
                Add New
              </button>
            )}
          </div>
        </div>

        {!showAllPhotos && progressPhotos.length > 2 && (
          <div className="mb-3 text-sm text-gray-500 flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            Showing last 2 photo sessions. Click "History" to see all {progressPhotos.length} entries.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedPhotos.length === 0 ? (
            <div className="col-span-full text-center py-6 text-gray-500">
              No progress photos yet
            </div>
          ) : (
            displayedPhotos.map((photos, index) => (
              <div key={index} className="space-y-2 bg-gray-50 p-3 rounded-xl">
                <div className="text-sm text-gray-600 flex items-center">
                  <Calendar className="h-4 w-4 mr-1 text-blue-500" />
                  {new Date(photos.date).toLocaleDateString()}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => handleImageClick(photos.frontView, `Front View - ${new Date(photos.date).toLocaleDateString()}`)}
                  >
                    <img
                      src={photoService.getThumbnailUrl(photos.frontView, 150, 150)}
                      alt="Front view"
                      className="w-full h-32 object-cover rounded-lg transition-transform group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all rounded-lg flex items-center justify-center">
                      <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="absolute bottom-1 left-1 bg-black bg-opacity-50 text-white text-xs px-1 rounded">
                      Front
                    </div>
                  </div>
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => handleImageClick(photos.sideView, `Side View - ${new Date(photos.date).toLocaleDateString()}`)}
                  >
                    <img
                      src={photoService.getThumbnailUrl(photos.sideView, 150, 150)}
                      alt="Side view"
                      className="w-full h-32 object-cover rounded-lg transition-transform group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all rounded-lg flex items-center justify-center">
                      <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="absolute bottom-1 left-1 bg-black bg-opacity-50 text-white text-xs px-1 rounded">
                      Side
                    </div>
                  </div>
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => handleImageClick(photos.backView, `Back View - ${new Date(photos.date).toLocaleDateString()}`)}
                  >
                    <img
                      src={photoService.getThumbnailUrl(photos.backView, 150, 150)}
                      alt="Back view"
                      className="w-full h-32 object-cover rounded-lg transition-transform group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all rounded-lg flex items-center justify-center">
                      <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="absolute bottom-1 left-1 bg-black bg-opacity-50 text-white text-xs px-1 rounded">
                      Back
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Progress Feedback Section */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <MessageSquare className="h-5 w-5 mr-2 text-purple-600" />
            Progress Feedback
          </h3>
          {!readOnly && (
            <button
              onClick={() => setShowFeedbackForm(true)}
              className="flex items-center px-3 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
            >
              <Send className="h-4 w-4 mr-1" />
              Add Feedback
            </button>
          )}
        </div>

        {/* Feedback Form */}
        {showFeedbackForm && !readOnly && (
          <div className="mb-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
            <form onSubmit={handleProgressFeedbackSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Share your progress thoughts and feelings
                </label>
                <textarea
                  value={progressFeedback}
                  onChange={(e) => setProgressFeedback(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 text-sm"
                  rows={4}
                  placeholder="How are you feeling about your progress? Any challenges or victories to share with your coach?"
                  disabled={feedbackSubmitting}
                />
              </div>

              {/* File attachment for feedback */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600 hover:text-purple-600 transition-colors">
                  <Paperclip className="h-4 w-4" />
                  <span>{feedbackFile ? 'Change file' : 'Attach a file'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > 5 * 1024 * 1024) {
                          setFeedbackError('File size must be under 5MB');
                          return;
                        }
                        setFeedbackFile(file);
                        setFeedbackError(null);
                      }
                    }}
                  />
                </label>
                {feedbackFile && (
                  <div className="mt-1 flex items-center gap-2 text-sm bg-purple-50 text-purple-700 px-3 py-1.5 rounded-lg">
                    <Paperclip className="h-3.5 w-3.5 flex-shrink-0" />
                    <span className="truncate">{feedbackFile.name}</span>
                    <button
                      onClick={() => setFeedbackFile(null)}
                      className="ml-auto flex-shrink-0 text-purple-500 hover:text-red-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {feedbackError && (
                <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">
                  {feedbackError}
                </div>
              )}

              {feedbackSuccess && (
                <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm flex items-center">
                  <div className="mr-2">✅</div>
                  <div>Feedback submitted successfully! Your coach will see this.</div>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!progressFeedback.trim() || feedbackSubmitting}
                  className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                >
                  {feedbackSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-white mr-2"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-1" />
                      Submit Feedback
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFeedbackForm(false);
                    setProgressFeedback('');
                    setFeedbackError(null);
                    setFeedbackSuccess(false);
                  }}
                  className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Previous Feedback */}
        <div className="space-y-3">
          {userProgressFeedback.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="font-medium">No progress feedback yet</p>
              <p className="text-sm mt-1">
                {readOnly
                  ? "This user hasn't shared any progress feedback."
                  : "Share your thoughts about your fitness journey with your coach."
                }
              </p>
            </div>
          ) : (
            <>
              {(showAllFeedback ? userProgressFeedback : userProgressFeedback.slice(0, 2)).map((feedback, index) => (
                <div key={feedback._id} className="bg-gray-50 p-4 rounded-lg border">
                  <div className="flex justify-between items-start mb-2">
                    <div className="text-sm text-gray-600 flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {new Date(feedback.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                  <div className="text-gray-800 whitespace-pre-wrap break-words text-sm leading-relaxed" style={{ overflowWrap: 'anywhere' }}>
                    {feedback.feedback}
                  </div>
                  {/* Show attachments if any */}
                  {feedback.attachments && feedback.attachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {feedback.attachments.map((att: any, idx: number) => (
                        <a
                          key={idx}
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 hover:underline bg-purple-50 px-3 py-2 rounded-lg"
                        >
                          <Paperclip className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="truncate">{att.fileName}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {userProgressFeedback.length > 3 && (
                <button
                  onClick={() => setShowAllFeedback(!showAllFeedback)}
                  className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center mx-auto"
                >
                  <History className="h-4 w-4 mr-1" />
                  {showAllFeedback ? 'Show Less' : `Show All ${userProgressFeedback.length} Feedback`}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Measurements Modal */}
      <Modal
        isOpen={showMeasurementsForm}
        onClose={() => setShowMeasurementsForm(false)}
        title="Add New Measurements"
      >
        <form onSubmit={handleMeasurementsSubmit} className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
              <input
                type="number"
                value={newMeasurements.weight}
                onChange={(e) => setNewMeasurements(prev => ({ ...prev, weight: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chest (cm)</label>
              <input
                type="number"
                value={newMeasurements.chest}
                onChange={(e) => setNewMeasurements(prev => ({ ...prev, chest: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Biceps (cm)</label>
              <input
                type="number"
                value={newMeasurements.biceps}
                onChange={(e) => setNewMeasurements(prev => ({ ...prev, biceps: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Waist (cm)</label>
              <input
                type="number"
                value={newMeasurements.waist}
                onChange={(e) => setNewMeasurements(prev => ({ ...prev, waist: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </div>
          <div className="pt-4 border-t border-gray-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowMeasurementsForm(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-md hover:opacity-90"
            >
              Save Measurements
            </button>
          </div>
        </form>
      </Modal>

      {/* Photos Modal */}
      <Modal
        isOpen={showPhotosForm}
        onClose={() => setShowPhotosForm(false)}
        title="Add Progress Photos"
      >
        <form onSubmit={handlePhotoSubmit} className="flex flex-col h-full">
          <div className="space-y-4 flex-1 min-h-0">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Front View</label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange('frontView')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              {photoPreviewUrls.frontView && (
                <div className="mt-2">
                  <img src={photoPreviewUrls.frontView} alt="Front preview" className="h-16 sm:h-24 object-cover rounded-lg" />
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Side View</label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange('sideView')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              {photoPreviewUrls.sideView && (
                <div className="mt-2">
                  <img src={photoPreviewUrls.sideView} alt="Side preview" className="h-16 sm:h-24 object-cover rounded-lg" />
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Back View</label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange('backView')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              {photoPreviewUrls.backView && (
                <div className="mt-2">
                  <img src={photoPreviewUrls.backView} alt="Back preview" className="h-16 sm:h-24 object-cover rounded-lg" />
                </div>
              )}
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-gray-200 flex justify-end gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowPhotosForm(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className={`px-4 py-2 text-sm font-medium text-white rounded-md transition-colors ${isUploading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:opacity-90'
                }`}
            >
              {isUploading ? 'Uploading...' : 'Upload Photos'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Image Modal */}
      {selectedImage && (
        <ImageModal
          isOpen={!!selectedImage}
          onClose={() => setSelectedImage(null)}
          imageUrl={selectedImage.url}
          title={selectedImage.title}
        />
      )}
    </div>
  );
};

export default ProgressTracker;