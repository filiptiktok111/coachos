import React, { useState, useEffect } from 'react';
import { X, ArrowLeft, Play, Loader2 } from 'lucide-react';
import { getExercises, Exercise, ExercisesByCategory } from '../services/exerciseService';

interface ExerciseVideosModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const CATEGORIES = [
    { id: 'chest', label: 'Chest', emoji: '🏋️', color: 'from-red-500 to-red-600' },
    { id: 'back', label: 'Back', emoji: '💪', color: 'from-blue-500 to-blue-600' },
    { id: 'arms', label: 'Arms', emoji: '🦾', color: 'from-purple-500 to-purple-600' },
    { id: 'legs', label: 'Legs', emoji: '🦵', color: 'from-green-500 to-green-600' },
    { id: 'shoulders', label: 'Shoulders', emoji: '🤸', color: 'from-orange-500 to-orange-600' },
];

const ExerciseVideosModal: React.FC<ExerciseVideosModalProps> = ({ isOpen, onClose }) => {
    const [exercises, setExercises] = useState<ExercisesByCategory>({});
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            fetchExercises();
        } else {
            document.body.style.overflow = 'unset';
            setSelectedCategory(null);
            setSelectedExercise(null);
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

    if (!isOpen) return null;

    const handleBack = () => {
        if (selectedExercise) {
            setSelectedExercise(null);
        } else if (selectedCategory) {
            setSelectedCategory(null);
        } else {
            onClose();
        }
    };

    const currentTitle = selectedExercise
        ? selectedExercise.name
        : selectedCategory
            ? CATEGORIES.find(c => c.id === selectedCategory)?.label || ''
            : 'Exercise Videos';

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-2 sm:p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
                    <div className="flex items-center gap-2">
                        {(selectedCategory || selectedExercise) && (
                            <button
                                onClick={handleBack}
                                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <ArrowLeft className="h-5 w-5 text-gray-600" />
                            </button>
                        )}
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900">{currentTitle}</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                        </div>
                    ) : selectedExercise ? (
                        /* Video Player */
                        <div className="space-y-4">
                            <div className="bg-black rounded-xl overflow-hidden aspect-video">
                                <video
                                    src={selectedExercise.videoUrl}
                                    controls
                                    autoPlay
                                    className="w-full h-full object-contain"
                                    controlsList="nodownload"
                                >
                                    Your browser does not support the video tag.
                                </video>
                            </div>
                            <div className="bg-blue-50 text-blue-700 p-3 rounded-lg text-sm">
                                💡 Watch the full video to learn proper form and technique for this exercise.
                            </div>
                        </div>
                    ) : selectedCategory ? (
                        /* Exercise List */
                        <div className="space-y-2">
                            {(exercises[selectedCategory] || []).length === 0 ? (
                                <div className="text-center py-12 text-gray-500">
                                    <p className="text-lg font-medium mb-1">No exercises yet</p>
                                    <p className="text-sm">Your coach hasn't added exercises to this category yet.</p>
                                </div>
                            ) : (
                                (exercises[selectedCategory] || []).map((exercise) => (
                                    <button
                                        key={exercise.id}
                                        onClick={() => setSelectedExercise(exercise)}
                                        className="w-full flex items-center gap-3 p-3 bg-gray-50 hover:bg-blue-50 rounded-xl transition-colors text-left group"
                                    >
                                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-2.5 rounded-lg flex-shrink-0">
                                            <Play className="h-4 w-4 text-white" />
                                        </div>
                                        <span className="font-medium text-gray-900 group-hover:text-blue-700 transition-colors">
                                            {exercise.name}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    ) : (
                        /* Category Grid */
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {CATEGORIES.map((cat) => {
                                const count = (exercises[cat.id] || []).length;
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md hover:border-blue-300 transition-all text-left group"
                                    >
                                        <div className={`bg-gradient-to-r ${cat.color} w-14 h-14 rounded-xl flex items-center justify-center text-2xl`}>
                                            {cat.emoji}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                                                {cat.label}
                                            </h3>
                                            <p className="text-sm text-gray-500">
                                                {count} {count === 1 ? 'exercise' : 'exercises'}
                                            </p>
                                        </div>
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

export default ExerciseVideosModal;
