const API_BASE_URL = 'https://client-api.onrender.com';

export interface PhotoUploadData {
  frontView: File;
  sideView: File;
  backView: File;
}

export interface PhotoUploadResponse {
  message: string;
  photos: {
    date: string;
    frontView: string;
    sideView: string;
    backView: string;
  };
  user: {
    id: string;
    name: string;
    progressPhotos: any[];
  };
}

class PhotoService {
  /**
   * Upload progress photos to Cloudinary via backend
   */
  async uploadProgressPhotos(userId: string, photos: PhotoUploadData): Promise<PhotoUploadResponse> {
    try {
      // Create FormData object (NOT base64!)
      const formData = new FormData();
      formData.append('frontView', photos.frontView);
      formData.append('sideView', photos.sideView);
      formData.append('backView', photos.backView);

      console.log('Uploading photos for user:', userId);
      console.log('Photos to upload:', {
        frontView: photos.frontView.name,
        sideView: photos.sideView.name,
        backView: photos.backView.name,
      });

      // Fix: Use the same auth system as the rest of the app
      const tokenData = localStorage.getItem('auth_token');
      if (!tokenData) {
        throw new Error('No authentication token found');
      }

      let token;
      try {
        const parsed = JSON.parse(tokenData);
        token = parsed.token;
      } catch (error) {
        console.error('Error parsing auth token:', error);
        throw new Error('Invalid authentication token');
      }

      if (!token) {
        throw new Error('Authentication token is empty');
      }

      const response = await fetch(`${API_BASE_URL}/api/photos/progress/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          // NOTE: DO NOT set Content-Type header for FormData!
          // Browser will set it automatically with boundary
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Upload failed: ${response.status}`);
      }

      const result = await response.json();
      console.log('Photo upload successful:', result);
      
      return result;
    } catch (error) {
      console.error('Photo upload error:', error);
      throw error;
    }
  }

  /**
   * Check if photo URL is from Cloudinary (new system) or base64 (old system)
   */
  isCloudinaryUrl(url: string): boolean {
    return url.startsWith('https://res.cloudinary.com/') || url.startsWith('http://res.cloudinary.com/');
  }

  /**
   * Get optimized thumbnail URL for Cloudinary images
   */
  getThumbnailUrl(originalUrl: string, width: number = 200, height: number = 200): string {
    if (!this.isCloudinaryUrl(originalUrl)) {
      // Return original URL for base64 images (backwards compatibility)
      return originalUrl;
    }

    // Transform Cloudinary URL to add thumbnail parameters
    return originalUrl.replace('/upload/', `/upload/w_${width},h_${height},c_fill,q_auto,f_auto/`);
  }

  /**
   * Get optimized URL for different screen sizes
   */
  getResponsiveUrl(originalUrl: string, size: 'small' | 'medium' | 'large'): string {
    if (!this.isCloudinaryUrl(originalUrl)) {
      return originalUrl;
    }

    const dimensions = {
      small: 'w_400,h_400',
      medium: 'w_800,h_800', 
      large: 'w_1200,h_1200'
    };

    return originalUrl.replace('/upload/', `/upload/${dimensions[size]},c_limit,q_auto,f_auto/`);
  }
}

export default new PhotoService(); 