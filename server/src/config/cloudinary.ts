import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configure Cloudinary storage for multer
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'fitness-tracker/progress-photos', // Organized folder structure
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 800, height: 800, crop: 'limit' }, // Limit max size for storage efficiency
      { quality: 'auto' }, // Auto optimize quality (80-90% typically)
      { fetch_format: 'auto' } // Auto convert to best format (WebP when supported)
    ],
  } as any,
});

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
  }
});

// Allowed MIME types for feedback attachments
const allowedFeedbackMimeTypes = [
  'image/jpeg', 'image/png', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain'
];

// Image MIME types (these upload as resource_type: 'image')
const imageMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

// Use multer MEMORY storage for feedback — we manually upload to Cloudinary
// so we can set the correct resource_type (image vs raw) per file
export const feedbackUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
  },
  fileFilter: (_req, file, cb) => {
    if (allowedFeedbackMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type not allowed: ${file.mimetype}. Allowed: images, PDF, DOC, DOCX, TXT`));
    }
  }
});

/**
 * Manually upload a feedback file to Cloudinary with the correct resource_type.
 * Images → resource_type: 'image'
 * Documents (PDF, DOC, DOCX, TXT) → resource_type: 'raw' (prevents corruption)
 *
 * IMPORTANT: upload_stream does NOT carry filename metadata, so we must explicitly
 * set public_id with the file extension. Without it, the URL has no extension and
 * browsers can't identify the file type.
 */
export const uploadFeedbackToCloudinary = (file: Express.Multer.File): Promise<{ secure_url: string; public_id: string }> => {
  return new Promise((resolve, reject) => {
    const isImage = imageMimeTypes.includes(file.mimetype);
    const resourceType = isImage ? 'image' : 'raw';

    // For raw files, include the original filename with extension in the public_id
    // so the URL ends with the correct extension (e.g., .docx, .txt, .pdf)
    // Without this, browsers won't know how to open the downloaded file
    const timestamp = Date.now();
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const publicId = resourceType === 'raw'
      ? `feedback_${timestamp}_${sanitizedName}`
      : undefined; // Let Cloudinary auto-generate for images

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'fitness-tracker/feedback-attachments',
        resource_type: resourceType,
        ...(publicId ? { public_id: publicId } : {}),
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          reject(error);
        } else if (result) {
          resolve({ secure_url: result.secure_url, public_id: result.public_id });
        } else {
          reject(new Error('Cloudinary upload returned no result'));
        }
      }
    );

    uploadStream.end(file.buffer);
  });
};

// Allowed image MIME types for progress photos
const allowedProgressPhotoMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

// Use multer MEMORY storage for progress photos — we manually upload to Cloudinary
// so we can catch and handle Cloudinary errors (prevents unhandled rejection crashes)
export const progressPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
  },
  fileFilter: (_req, file, cb) => {
    if (allowedProgressPhotoMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid image type: ${file.mimetype}. Allowed: JPEG, PNG, WebP`));
    }
  }
});

/**
 * Manually upload a progress photo to Cloudinary with proper error handling.
 * Uses upload_stream to send the file buffer, applies transformations,
 * and returns the secure URL.
 *
 * This replaces the automatic multer-storage-cloudinary approach which
 * could cause unhandled promise rejections on invalid files.
 */
export const uploadProgressPhotoToCloudinary = (file: Express.Multer.File): Promise<{ secure_url: string; public_id: string }> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'fitness-tracker/progress-photos',
        resource_type: 'image',
        transformation: [
          { width: 800, height: 800, crop: 'limit' },
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary progress photo upload error:', error);
          reject(error);
        } else if (result) {
          resolve({ secure_url: result.secure_url, public_id: result.public_id });
        } else {
          reject(new Error('Cloudinary upload returned no result'));
        }
      }
    );

    uploadStream.end(file.buffer);
  });
};

// Allowed video MIME types for exercise videos
const allowedVideoMimeTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];

// Use multer MEMORY storage for exercise videos — we manually upload to Cloudinary
// so we can catch and handle Cloudinary errors (prevents unhandled rejection crashes)
export const exerciseVideoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit for videos
  },
  fileFilter: (_req, file, cb) => {
    if (allowedVideoMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid video type: ${file.mimetype}. Allowed: MP4, MOV, AVI, WebM`));
    }
  }
});

/**
 * Manually upload an exercise video to Cloudinary with proper error handling.
 * Uses upload_stream to send the file buffer, applies transformations,
 * and returns the secure URL + public_id.
 */
export const uploadExerciseVideoToCloudinary = (file: Express.Multer.File): Promise<{ secure_url: string; public_id: string }> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'fitness-tracker/exercise-videos',
        resource_type: 'video',
        transformation: [
          { quality: 'auto' },
          { fetch_format: 'mp4' }
        ],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary exercise video upload error:', error);
          reject(error);
        } else if (result) {
          resolve({ secure_url: result.secure_url, public_id: result.public_id });
        } else {
          reject(new Error('Cloudinary upload returned no result'));
        }
      }
    );

    uploadStream.end(file.buffer);
  });
};

export { cloudinary }; 