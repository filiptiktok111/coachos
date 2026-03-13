import api from './api';

export interface Exercise {
    id: string;
    name: string;
    category: string;
    videoUrl: string;
    thumbnailUrl?: string;
}

export type ExercisesByCategory = Record<string, Exercise[]>;

export const getExercises = async (): Promise<ExercisesByCategory> => {
    const response = await api.get('/api/exercises');
    return response.data;
};

export const getExercisesByCategory = async (category: string): Promise<Exercise[]> => {
    const response = await api.get(`/api/exercises/${category}`);
    return response.data;
};

export const uploadExercise = async (
    name: string,
    category: string,
    videoFile: File
): Promise<Exercise> => {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('category', category);
    formData.append('video', videoFile);

    const response = await api.post('/api/exercises', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.exercise;
};

export const deleteExercise = async (id: string): Promise<void> => {
    await api.delete(`/api/exercises/${id}`);
};
