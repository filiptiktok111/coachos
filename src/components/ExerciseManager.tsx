import React, { useState, useEffect } from 'react';
import { X, Upload, Trash2, Loader2, Video, ArrowLeft } from 'lucide-react';
import { getExercises, uploadExercise, deleteExercise, Exercise, ExercisesByCategory } from '../services/exerciseService';

interface ExerciseManagerProps {
    isOpen: boolean;
    onClose: () => void;
}

const CATEGORIES = [
    { id: 'chest', label: 'Chest', emoji: '🏋️' },
    { id: 'back', label: 'Back', emoji: '💪' },
    { id: 'arms', label: 'Arms', emoji: '🦾' },
    { id: 'legs', label: 'Legs', emoji: '🦵' },
    { id: 'shoulders', label: 'Shoulders', emoji: '🤸' },
];

const ExerciseManager: React.FC<ExerciseManagerProps> = ({ isOpen, onClose }) => {
    const [exercises, setExercises] = useState<ExercisesByCategory>({});
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [showUploadForm, setShowUploadForm] = useState(false);

    // Upload form state
    const [newName, setNewName] = useState('');
    const [newCategory, setNewCategory] = useState('chest');
    const [newVideo, setNewVideo] = useState<File | null>(null);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            fetchExercises();
        } else {
            document.body.style.overflow = 'unset';
            setSelectedCategory(null);
            setShowUploadForm(false);
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    const fetchExercises = async () => {
        try {
            setLoading(true);
            const data = await getExercises();
            setExercises(data);
        } catch (error) {
            console.error('Failed to fetch exercises:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpload = async () => {
        if (!newName.trim() || !newVideo) return;

        try {
            setUploading(true);
            setUploadProgress('Uploading video to cloud...');
            await uploadExercise(newName.trim(), newCategory, newVideo);
            setUploadProgress('Done!');

            // Reset form
            setNewName('');
            setNewVideo(null);
            setShowUploadForm(false);

            // Refresh
            await fetchExercises();
        } catch (error) {
            console.error('Failed to upload exercise:', error);
            setUploadProgress('Upload failed. Please try again.');
        } finally {
            setUploading(false);
            setTimeout(() => setUploadProgress(''), 3000);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Delete exercise "${name}"? This will also remove the video.`)) return;

        try {
            await deleteExercise(id);
            await fetchExercises();
        } catch (error) {
            console.error('Failed to delete exercise:', error);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-2 sm:p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
                    <div className="flex items-center gap-2">
                        {selectedCategory && (
                            <button
                                onClick={() => { setSelectedCategory(null); setShowUploadForm(false); }}
                                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <ArrowLeft className="h-5 w-5 text-gray-600" />
                            </button>
                        )}
                        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 w-8 h-8 rounded-lg flex items-center justify-center mr-1">
                            <Video className="h-4 w-4 text-white" />
                        </div>
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                            {selectedCategory
                                ? CATEGORIES.find(c => c.id === selectedCategory)?.label + ' Exercises'
                                : 'Manage Exercise Videos'}
                        </h2>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                        </div>
                    ) : selectedCategory ? (
                        <div className="space-y-4">
                            {/* Upload Button */}
                            {!showUploadForm && (
                                <button
                                    onClick={() => { setShowUploadForm(true); setNewCategory(selectedCategory); }}
                                    className="w-full flex items-center justify-center gap-2 p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium"
                                >
                                    <Upload className="h-4 w-4" />
                                    Upload New Exercise
                                </button>
                            )}

                            {/* Upload Form */}
                            {showUploadForm && (
                                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
                                    <h3 className="font-semibold text-blue-900">New Exercise</h3>
                                    <input
                                        type="text"
                                        placeholder="Exercise name (e.g. Bench Press)"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                                    />
                                    <div>
                                        <label className="block text-sm font-medium text-blue-800 mb-1">Video File</label>
                                        <input
                                            type="file"
                                            accept="video/*"
                                            onChange={(e) => setNewVideo(e.target.files?.[0] || null)}
                                            className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                                        />
                                    </div>

                                    {uploadProgress && (
                                        <p className="text-sm text-blue-700 flex items-center gap-2">
                                            {uploading && <Loader2 className="h-3 w-3 animate-spin" />}
                                            {uploadProgress}
                                        </p>
                                    )}

                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleUpload}
                                            disabled={!newName.trim() || !newVideo || uploading}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                                        >
                                            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                            {uploading ? 'Uploading...' : 'Upload'}
                                        </button>
                                        <button
                                            onClick={() => { setShowUploadForm(false); setNewName(''); setNewVideo(null); }}
                                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm"
                                            disabled={uploading}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Exercise List */}
                            {(exercises[selectedCategory] || []).length === 0 && !showUploadForm ? (
                                <div className="text-center py-8 text-gray-500">
                                    <p>No exercises in this category yet.</p>
                                </div>
                            ) : (
                                (exercises[selectedCategory] || []).map((exercise) => (
                                    <div
                                        key={exercise.id}
                                        className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-2 rounded-lg">
                                                <Video className="h-4 w-4 text-white" />
                                            </div>
                                            <span className="font-medium text-gray-900 text-sm">{exercise.name}</span>
                                        </div>
                                        <button
                                            onClick={() => handleDelete(exercise.id, exercise.name)}
                                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Delete exercise"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    ) : (
                        /* Category List */
                        <div className="space-y-2">
                            {CATEGORIES.map((cat) => {
                                const count = (exercises[cat.id] || []).length;
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-blue-50 rounded-xl transition-colors text-left"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">{cat.emoji}</span>
                                            <div>
                                                <h3 className="font-semibold text-gray-900">{cat.label}</h3>
                                                <p className="text-xs text-gray-500">{count} exercises</p>
                                            </div>
                                        </div>
                                        <ArrowLeft className="h-4 w-4 text-gray-400 rotate-180" />
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ExerciseManager;
