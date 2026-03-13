import { Router } from 'express';
import { Request, Response } from 'express';
import { progressPhotoUpload, uploadProgressPhotoToCloudinary } from '../config/cloudinary';
import { authenticateUser } from '../middleware/auth.middleware';
import User, { IUser } from '../models/User';
import { Types } from 'mongoose';
import { createNotification } from '../controllers/notification.controller';
import WebSocketService from '../services/websocket.service';

const router = Router();

// Upload progress photos (3 images: front, side, back)
// Uses memory storage + manual Cloudinary upload for proper error handling
router.post('/progress/:userId', authenticateUser, progressPhotoUpload.fields([
  { name: 'frontView', maxCount: 1 },
  { name: 'sideView', maxCount: 1 },
  { name: 'backView', maxCount: 1 }
]), async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    
    console.log('Photo upload request for user:', userId);
    console.log('Files received:', Object.keys(files || {}));
    
    // Validate user ID
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }
    
    // Check authorization
    const currentUser = req.user as IUser;
    if (currentUser.role !== 'admin' && currentUser._id.toString() !== userId) {
      res.status(403).json({ message: 'Not authorized to upload photos for this user' });
      return;
    }
    
    // Validate all files are uploaded
    if (!files?.frontView || !files?.sideView || !files?.backView) {
      res.status(400).json({ 
        message: 'All three photos (front, side, back) are required',
        received: Object.keys(files || {})
      });
      return;
    }
    
    // Upload each photo to Cloudinary manually (with proper error handling)
    console.log('🚀 Uploading progress photos to Cloudinary...');
    
    let frontResult, sideResult, backResult;
    try {
      [frontResult, sideResult, backResult] = await Promise.all([
        uploadProgressPhotoToCloudinary(files.frontView[0]),
        uploadProgressPhotoToCloudinary(files.sideView[0]),
        uploadProgressPhotoToCloudinary(files.backView[0]),
      ]);
    } catch (uploadError: any) {
      console.error('❌ Cloudinary upload failed:', uploadError);
      const errorMsg = uploadError?.message || 'Unknown upload error';
      res.status(400).json({
        message: `Photo upload failed: ${errorMsg}. Please ensure your images are valid JPEG, PNG, or WebP files.`,
      });
      return;
    }
    
    const progressPhotos = {
      date: new Date(),
      frontView: frontResult.secure_url,
      sideView: sideResult.secure_url,
      backView: backResult.secure_url,
    };
    
    console.log('✅ Cloudinary URLs generated:', {
      frontView: progressPhotos.frontView,
      sideView: progressPhotos.sideView,
      backView: progressPhotos.backView
    });
    
    // Save to database (only URLs, not file data)
    const user = await User.findByIdAndUpdate(
      userId,
      { $push: { progressPhotos } },
      { new: true }
    ).select('-password');
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    console.log('Progress photos saved successfully for user:', user.name);
    
    // 🔔 Send real-time notifications to admins if a user added progress photos
    if (currentUser.role === 'user') {
      console.log(`📸 User ${user.name} added new progress photos`);
      
      // Find admin users to notify
      const admins = await User.find({ role: 'admin' });
      
      if (admins.length > 0) {
        // Get WebSocket service from app
        const webSocketService = req.app.get('webSocketService') as WebSocketService;
        
        for (const admin of admins) {
          await createNotification(
            admin._id.toString(),
            'profile_update',
            `${user.name} has uploaded new progress photos showing their fitness journey.`,
            'photos',
            webSocketService,
            user._id.toString()
          );
        }
        
        console.log(`✅ Sent progress photo notifications to ${admins.length} admins`);
      }
    }
    
    res.json({
      message: 'Progress photos uploaded successfully',
      photos: progressPhotos,
      user: {
        id: user._id,
        name: user.name,
        progressPhotos: user.progressPhotos
      }
    });
    
  } catch (error) {
    console.error('Photo upload error:', error);
    res.status(500).json({ 
      message: 'Failed to upload photos',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;