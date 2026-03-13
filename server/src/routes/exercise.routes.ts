import { Router, Request, Response } from 'express';
import { cloudinary, exerciseVideoUpload, uploadExerciseVideoToCloudinary } from '../config/cloudinary';
import Exercise from '../models/Exercise';
import { authenticateUser, adminRequired } from '../middleware/auth.middleware';

const router = Router();

// GET /api/exercises — Get all exercises grouped by category
router.get('/', authenticateUser, async (req: Request, res: Response) => {
    try {
        const exercises = await Exercise.find({}).sort({ category: 1, name: 1 });

        // Group by category
        const grouped: Record<string, any[]> = {
            chest: [],
            back: [],
            arms: [],
            legs: [],
            shoulders: [],
        };

        exercises.forEach(exercise => {
            if (grouped[exercise.category]) {
                grouped[exercise.category].push({
                    id: exercise._id,
                    name: exercise.name,
                    videoUrl: exercise.videoUrl,
                    thumbnailUrl: exercise.thumbnailUrl,
                    category: exercise.category,
                });
            }
        });

        res.json(grouped);
    } catch (error) {
        console.error('Error fetching exercises:', error);
        res.status(500).json({ error: 'Failed to fetch exercises' });
    }
});

// GET /api/exercises/:category — Get exercises by category
router.get('/:category', authenticateUser, async (req: Request, res: Response) => {
    try {
        const { category } = req.params;
        const validCategories = ['chest', 'back', 'arms', 'legs', 'shoulders'];

        if (!validCategories.includes(category)) {
            res.status(400).json({ error: 'Invalid category' });
            return;
        }

        const exercises = await Exercise.find({ category }).sort({ name: 1 });

        res.json(exercises.map(exercise => ({
            id: exercise._id,
            name: exercise.name,
            videoUrl: exercise.videoUrl,
            thumbnailUrl: exercise.thumbnailUrl,
            category: exercise.category,
        })));
    } catch (error) {
        console.error('Error fetching exercises by category:', error);
        res.status(500).json({ error: 'Failed to fetch exercises' });
    }
});

// POST /api/exercises — Admin: upload new exercise with video
// Uses memory storage + manual Cloudinary upload for proper error handling
router.post(
    '/',
    authenticateUser,
    adminRequired,
    exerciseVideoUpload.single('video'),
    async (req: Request, res: Response) => {
        try {
            const { name, category } = req.body;
            const file = req.file;

            if (!name || !category || !file) {
                res.status(400).json({ error: 'Name, category, and video file are required' });
                return;
            }

            const validCategories = ['chest', 'back', 'arms', 'legs', 'shoulders'];
            if (!validCategories.includes(category)) {
                res.status(400).json({ error: 'Invalid category' });
                return;
            }

            // Upload video to Cloudinary manually (with proper error handling)
            console.log('🚀 Uploading exercise video to Cloudinary...');

            let uploadResult;
            try {
                uploadResult = await uploadExerciseVideoToCloudinary(file);
            } catch (uploadError: any) {
                console.error('❌ Cloudinary video upload failed:', uploadError);
                const errorMsg = uploadError?.message || 'Unknown upload error';
                res.status(400).json({
                    error: `Video upload failed: ${errorMsg}. Please ensure your video is a valid MP4, MOV, AVI, or WebM file.`,
                });
                return;
            }

            const videoUrl = uploadResult.secure_url;
            const publicId = uploadResult.public_id;

            // Generate thumbnail URL from Cloudinary video
            const thumbnailUrl = cloudinary.url(publicId, {
                resource_type: 'video',
                format: 'jpg',
                transformation: [
                    { width: 400, height: 300, crop: 'fill' },
                    { quality: 'auto' },
                    { start_offset: '0' }
                ]
            });

            const exercise = new Exercise({
                name,
                category,
                videoUrl,
                videoPublicId: publicId,
                thumbnailUrl,
            });

            await exercise.save();

            console.log(`✅ Exercise "${name}" uploaded to ${category} category`);

            res.status(201).json({
                message: 'Exercise created successfully',
                exercise: {
                    id: exercise._id,
                    name: exercise.name,
                    category: exercise.category,
                    videoUrl: exercise.videoUrl,
                    thumbnailUrl: exercise.thumbnailUrl,
                },
            });
        } catch (error) {
            console.error('Error creating exercise:', error);
            res.status(500).json({ error: 'Failed to create exercise' });
        }
    }
);

// DELETE /api/exercises/:id — Admin: delete exercise
router.delete('/:id', authenticateUser, adminRequired, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const exercise = await Exercise.findById(id);

        if (!exercise) {
            res.status(404).json({ error: 'Exercise not found' });
            return;
        }

        // Delete video from Cloudinary
        try {
            await cloudinary.uploader.destroy(exercise.videoPublicId, {
                resource_type: 'video',
            });
            console.log(`🗑️ Deleted video from Cloudinary: ${exercise.videoPublicId}`);
        } catch (cloudinaryError) {
            console.error('Failed to delete video from Cloudinary:', cloudinaryError);
            // Continue with database deletion even if Cloudinary fails
        }

        await Exercise.findByIdAndDelete(id);

        console.log(`✅ Exercise "${exercise.name}" deleted from ${exercise.category}`);

        res.json({ message: 'Exercise deleted successfully' });
    } catch (error) {
        console.error('Error deleting exercise:', error);
        res.status(500).json({ error: 'Failed to delete exercise' });
    }
});

export default router;
