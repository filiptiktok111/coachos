import mongoose, { Document, Schema } from 'mongoose';

export interface IExercise extends Document {
    name: string;
    category: 'chest' | 'back' | 'arms' | 'legs' | 'shoulders';
    videoUrl: string;
    videoPublicId: string;
    thumbnailUrl?: string;
    createdAt: Date;
    updatedAt: Date;
}

const ExerciseSchema = new Schema<IExercise>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        category: {
            type: String,
            required: true,
            enum: ['chest', 'back', 'arms', 'legs', 'shoulders'],
        },
        videoUrl: {
            type: String,
            required: true,
        },
        videoPublicId: {
            type: String,
            required: true,
        },
        thumbnailUrl: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

// Compound index for efficient category queries
ExerciseSchema.index({ category: 1, name: 1 });

export default mongoose.model<IExercise>('Exercise', ExerciseSchema);
