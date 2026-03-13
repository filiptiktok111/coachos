import { LoginCredentials, RegisterData, AuthUser, PlanUpdateData, UserMeasurements, ProgressPhotos, FitnessGoals, PlanType } from '../types';
import api from './api';

// Payment details interface
export interface PaymentDetails {
  userId: string;
  stripeCustomerId: string;
  lastPaymentDate: string;
  nextPaymentDate: string;
  subscriptionStatus: 'active' | 'past_due' | 'canceled' | 'incomplete' | 'trialing' | 'admin' | 'expired';
  amount: number;
  paymentMethod: string;
  daysRemaining: number;
  subscriptionId?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  subscriptionEndDate?: string;
  paymentHistory: Array<{
    id: string;
    amount: number;
    status: string;
    created: string;
    description: string;
  }>;
  message?: string;
}

// Save auth data to localStorage
export const saveAuthUser = (user: AuthUser, token: string): void => {
  console.log('Saving auth user:', user, 'with token:', token);
  localStorage.setItem('auth_user', JSON.stringify(user));
  localStorage.setItem('auth_token', JSON.stringify({
    token,
    expiresAt: new Date().getTime() + 7 * 24 * 60 * 60 * 1000, // 7 days
  }));
};

// Get authenticated user from localStorage
export const getAuthUser = (): AuthUser | null => {
  const userData = localStorage.getItem('auth_user');
  const tokenData = localStorage.getItem('auth_token');

  if (!userData || !tokenData) {
    console.log('No user data or token found in localStorage');
    return null;
  }

  const token = JSON.parse(tokenData);

  if (token.expiresAt < new Date().getTime()) {
    console.log('Token expired');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    return null;
  }

  const user = JSON.parse(userData);
  console.log('Retrieved user from localStorage:', user);
  return user;
};

// Clear auth data from localStorage
export const logout = (): void => {
  console.log('Logging out, clearing auth data');
  localStorage.removeItem('auth_user');
  localStorage.removeItem('auth_token');
};

// Login user
export const login = async (credentials: LoginCredentials): Promise<AuthUser> => {
  try {
    console.log('Attempting login with:', credentials.email);
    const response = await api.post('/api/auth/login', credentials);
    const { token, user } = response.data;

    console.log('Login successful, received user:', user);

    // Convert mongodb _id to id
    const authUser: AuthUser = {
      ...user,
      id: user.id || user._id
    };

    saveAuthUser(authUser, token);
    return authUser;
  } catch (error: any) {
    console.error('Login error:', error);
    // Check if email verification is required
    if (error.response?.data?.requiresVerification) {
      const verifyError: any = new Error(error.response.data.message);
      verifyError.requiresVerification = true;
      verifyError.email = error.response.data.email;
      throw verifyError;
    }
    throw new Error(error.response?.data?.message || 'Login failed');
  }
};

// Register new user
export const register = async (userData: RegisterData): Promise<AuthUser> => {
  try {
    console.log('Attempting registration with:', userData.email);
    console.log('Admin code provided:', userData.adminCode ? 'YES' : 'NO');

    const response = await api.post('/api/auth/register', userData);

    // Check if email verification is required (regular users)
    if (response.data.requiresVerification) {
      console.log('Registration successful - email verification required for:', response.data.email);
      // Throw a special error that AuthContext can detect
      const error: any = new Error('EMAIL_VERIFICATION_REQUIRED');
      error.requiresVerification = true;
      error.email = response.data.email;
      throw error;
    }

    // Admin registration - returns token and user directly
    const { token, user } = response.data;

    console.log('Registration successful, received user:', user);
    console.log('User role from server:', user.role);

    // Convert mongodb _id to id
    const authUser: AuthUser = {
      ...user,
      id: user.id || user._id
    };

    console.log('AuthUser to be saved:', authUser);
    saveAuthUser(authUser, token);
    console.log('User after saving, with role:', authUser.role);
    return authUser;
  } catch (error: any) {
    // Re-throw verification errors as-is
    if (error.requiresVerification) {
      throw error;
    }
    console.error('Registration error:', error);
    throw new Error(error.response?.data?.message || 'Registration failed');
  }
};

// Get current user data
export const getCurrentUser = async (): Promise<AuthUser> => {
  try {
    console.log('Fetching current user data');
    const response = await api.get('/api/auth/me');

    console.log('Received current user data:', response.data);

    // Convert mongodb _id to id
    const user: AuthUser = {
      ...response.data,
      id: response.data.id || response.data._id
    };

    return user;
  } catch (error: any) {
    console.error('Get current user error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get user data');
  }
};

// Get all users (admin only)
export const getAllUsers = async (): Promise<AuthUser[]> => {
  try {
    console.log('Fetching all users');
    const response = await api.get('/api/users');

    console.log('Received users:', response.data);

    // Convert mongodb _id to id
    return response.data.map((user: any) => ({
      ...user,
      id: user.id || user._id
    }));
  } catch (error: any) {
    console.error('Get all users error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get users');
  }
};

// Get admin users
export const getAdminUsers = async (): Promise<AuthUser[]> => {
  try {
    console.log('Fetching admin users');
    const response = await api.get('/api/users/admins');

    console.log('Received admin users:', response.data);

    // Convert mongodb _id to id
    return response.data.map((user: any) => ({
      ...user,
      id: user.id || user._id
    }));
  } catch (error: any) {
    console.error('Get admin users error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get admin users');
  }
};

// Update user plan (workout, meal, supplement)
export const updateUserPlan = async (data: PlanUpdateData): Promise<void> => {
  try {
    console.log('🔄 Starting plan update request:', data);
    console.log('📡 API URL:', `${api.defaults.baseURL}/api/users/${data.userId}/plan`);

    const planKey = `${data.planType}Plan`;
    const requestBody = {
      planType: data.planType,
      planContent: data.planContent
    };

    console.log('📤 Request body:', requestBody);

    const response = await api.put(`/api/users/${data.userId}/plan`, requestBody);

    console.log('✅ Plan update response:', response.data);
    console.log('📊 Response status:', response.status);

    // Update local auth user if it's the current user
    const currentUser = getAuthUser();
    if (currentUser && currentUser.id === data.userId) {
      console.log('🔄 Updating local user data...');
      const updatedUser = {
        ...currentUser,
        [planKey]: data.planContent
      };
      const token = JSON.parse(localStorage.getItem('auth_token') || '{}').token;
      saveAuthUser(updatedUser, token);
      console.log('✅ Local user data updated');
    }
  } catch (error: any) {
    console.error('❌ Update user plan error:', error);
    console.error('🔍 Error response status:', error.response?.status);
    console.error('🔍 Error response data:', error.response?.data);
    console.error('🔍 Error message:', error.message);
    console.error('🔍 Full error object:', error);

    throw new Error(error.response?.data?.message || `Failed to update plan: ${error.message}`);
  }
};

// Update user progress (measurements and photos)
export const updateUserProgress = async (
  userId: string,
  measurements?: UserMeasurements,
  photos?: ProgressPhotos
): Promise<void> => {
  try {
    console.log('Updating user progress:', { userId, measurements, photos });

    if (measurements) {
      await api.post(`/api/users/${userId}/measurements`, measurements);
    }

    if (photos) {
      await api.post(`/api/users/${userId}/photos`, photos);
    }

    // Update local auth user if it's the current user
    const currentUser = getAuthUser();
    if (currentUser && currentUser.id === userId) {
      const updatedUser = { ...currentUser };

      if (measurements) {
        updatedUser.measurements = [
          ...(updatedUser.measurements || []),
          measurements,
        ];
      }

      if (photos) {
        updatedUser.progressPhotos = [
          ...(updatedUser.progressPhotos || []),
          photos,
        ];
      }

      const token = JSON.parse(localStorage.getItem('auth_token') || '{}').token;
      saveAuthUser(updatedUser, token);
    }
  } catch (error: any) {
    console.error('Update user progress error:', error);
    throw new Error(error.response?.data?.message || 'Failed to update progress');
  }
};

// Delete user (admin only)
export const deleteUser = async (userId: string): Promise<void> => {
  try {
    console.log('Deleting user:', userId);
    await api.delete(`/api/users/${userId}`);
    console.log('User deleted successfully');
  } catch (error: any) {
    console.error('Delete user error:', error);
    throw new Error(error.response?.data?.message || 'Failed to delete user');
  }
};

// Send user feedback on a specific plan (with optional file attachment)
export const sendPlanFeedback = async (userId: string, planType: string, feedback: string, file?: File): Promise<void> => {
  try {
    console.log(`Sending feedback for user ${userId} and plan type ${planType}:`, feedback);

    const formData = new FormData();
    formData.append('planType', planType);
    formData.append('feedback', feedback);
    if (file) {
      formData.append('attachment', file);
    }

    const response = await api.post(`/api/users/${userId}/feedback`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    console.log('Feedback saved successfully, server response:', response.data);
  } catch (error: any) {
    console.error('Send plan feedback error:', error);
    console.error('Error details:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to send feedback');
  }
};

// Get plan feedback (admin only)
export const getPlanFeedback = async (planType?: string, userId?: string): Promise<any[]> => {
  try {
    let url = '/api/users/feedback';
    const params = new URLSearchParams();

    if (planType) {
      params.append('planType', planType);
    }

    if (userId) {
      params.append('userId', userId);
    }

    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }

    const response = await api.get(url);
    return response.data;
  } catch (error: any) {
    console.error('Get plan feedback error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get plan feedback');
  }
};

// Get plan feedback for a specific user and plan type
export const getUserPlanFeedback = async (userId: string, planType: string): Promise<any> => {
  try {
    console.log(`Fetching feedback for user ${userId} and plan type ${planType}`);

    // Use the dedicated endpoint for user's own feedback
    const response = await api.get(`/api/users/${userId}/feedback/${planType}`);
    console.log('Feedback API response:', response.data);

    return response.data; // Return the feedback object directly
  } catch (error: any) {
    console.error('Get user plan feedback error:', error);

    // If we get a 404, this just means there's no feedback yet, which is not an error
    if (error.response && error.response.status === 404) {
      console.log('No feedback found for this plan');
      return null;
    }

    // For other errors, return null
    return null;
  }
};

// Send user progress feedback (with optional file attachment)
export const sendProgressFeedback = async (userId: string, feedback: string, file?: File): Promise<void> => {
  try {
    console.log(`Sending progress feedback for user ${userId}:`, feedback);

    const formData = new FormData();
    formData.append('feedback', feedback);
    if (file) {
      formData.append('attachment', file);
    }

    const response = await api.post(`/api/users/${userId}/progress-feedback`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    console.log('Progress feedback saved successfully, server response:', response.data);
  } catch (error: any) {
    console.error('Send progress feedback error:', error);
    console.error('Error details:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to send progress feedback');
  }
};

// Get progress feedback (admin only)
export const getProgressFeedback = async (userId?: string): Promise<any[]> => {
  try {
    let url = '/api/users/progress-feedback';
    const params = new URLSearchParams();

    if (userId) {
      params.append('userId', userId);
    }

    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }

    const response = await api.get(url);
    return response.data;
  } catch (error: any) {
    console.error('Get progress feedback error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get progress feedback');
  }
};

// Get user's own progress feedback
export const getUserProgressFeedback = async (userId: string): Promise<any[]> => {
  try {
    console.log(`Fetching progress feedback for user ${userId}`);

    const response = await api.get(`/api/users/${userId}/progress-feedback/list`);
    console.log('Progress feedback API response:', response.data);

    return response.data; // Return the feedback array
  } catch (error: any) {
    console.error('Get user progress feedback error:', error);

    // If we get a 404, this just means there's no feedback yet, which is not an error
    if (error.response && error.response.status === 404) {
      console.log('No progress feedback found for this user');
      return [];
    }

    // For other errors, return empty array
    return [];
  }
};

// Update user profile (name, email, fitness goals)
export const updateUserProfile = async (
  userId: string,
  data: {
    name?: string;
    email?: string;
    fitnessGoals?: FitnessGoals;
  }
): Promise<AuthUser> => {
  try {
    console.log('Updating user profile, data being sent:', JSON.stringify(data, null, 2));

    // Update on server
    const response = await api.put(`/api/users/${userId}/profile`, data);

    // The updated user data returned from the server
    const updatedUser = response.data;
    console.log('Received updated user data from server:', JSON.stringify(updatedUser, null, 2));

    // Clean up the returned data to match our AuthUser format
    const formattedUser: AuthUser = {
      ...updatedUser,
      id: updatedUser.id || updatedUser._id,
    };

    // Update local auth user if it's the current user
    const currentUser = getAuthUser();
    if (currentUser && currentUser.id === userId) {
      // Get existing fitnessGoals or create an empty object with default values
      const existingGoals = currentUser.fitnessGoals || {
        goal: '',
        trainingDays: 3,
        currentDiet: '',
        currentWorkout: '',
        allergies: ''
      };

      // Merge with new data, ensuring no undefined values
      const updatedGoals: FitnessGoals = {
        goal: data.fitnessGoals?.goal || existingGoals.goal || '',
        trainingDays: data.fitnessGoals?.trainingDays || existingGoals.trainingDays || 3,
        currentDiet: data.fitnessGoals?.currentDiet || existingGoals.currentDiet || '',
        currentWorkout: data.fitnessGoals?.currentWorkout || existingGoals.currentWorkout || '',
        allergies: data.fitnessGoals?.allergies || existingGoals.allergies || ''
      };

      // Create merged user with proper types
      const mergedUser = {
        ...currentUser,
        name: formattedUser.name || currentUser.name,
        email: formattedUser.email || currentUser.email,
        fitnessGoals: updatedGoals
      };

      console.log('Saving updated user to local storage:', JSON.stringify(mergedUser, null, 2));

      // Save to localStorage
      const token = JSON.parse(localStorage.getItem('auth_token') || '{}').token;
      saveAuthUser(mergedUser, token);
    }

    // Return the updated user
    return formattedUser;
  } catch (error: any) {
    console.error('Update user profile error:', error);
    throw new Error(error.response?.data?.message || 'Failed to update profile');
  }
};

// Get fresh plan data from the server for a specific user and plan type
export const getFreshPlanData = async (userId: string, planType: PlanType): Promise<string> => {
  try {
    // Skip for profile type as it's not a plan
    if (planType === 'profile') {
      throw new Error('Profile is not a valid plan type for this function');
    }

    console.log(`Fetching fresh ${planType} plan for user ${userId}`);
    // Call the specific API endpoint to get the latest plan content
    const response = await api.get(`/api/users/${userId}/plan/${planType}`);
    console.log('Received fresh plan data:', response.data);

    // Return the plan content
    return response.data.planContent;
  } catch (error: any) {
    console.error(`Get fresh ${planType} plan error:`, error);
    throw new Error(error.response?.data?.message || `Failed to get ${planType} plan`);
  }
};

// Get current user's payment details
export const getCurrentUserPayments = async (): Promise<PaymentDetails> => {
  try {
    const response = await api.get('/api/payments/current');
    return response.data;
  } catch (error: any) {
    console.error('Get current user payments error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get payment details');
  }
};

// Check subscription status for current user
export const checkSubscriptionStatus = async (): Promise<{
  isActive: boolean;
  subscriptionStatus: string;
  daysRemaining: number;
  subscriptionEndDate?: string;
  cancelAtPeriodEnd?: boolean;
  cancelledAt?: string;
}> => {
  try {
    const currentUser = getAuthUser();
    if (!currentUser) {
      throw new Error('No authenticated user');
    }

    // Admin users always have access
    if (currentUser.role === 'admin') {
      return {
        isActive: true,
        subscriptionStatus: 'admin',
        daysRemaining: 999,
      };
    }

    // For regular users, check their subscription status
    const response = await api.get('/api/users/subscription-status');
    return response.data;
  } catch (error: any) {
    console.error('Check subscription status error:', error);
    throw new Error(error.response?.data?.message || 'Failed to check subscription status');
  }
};

// Cancel user's own subscription (SIMPLIFIED - no Stripe subscription management)
export const cancelSubscription = async (): Promise<{
  message: string;
  subscription: {
    status: string;
    remainsActiveUntil: string;
    daysRemaining: number;
    cancelledAt: string;
    note?: string;
  };
}> => {
  try {
    const response = await api.post('/api/users/cancel-subscription');
    return response.data;
  } catch (error: any) {
    console.error('Cancel subscription error:', error);
    throw new Error(error.response?.data?.error || 'Failed to cancel subscription');
  }
};

// NEW: Renew subscription with one-time payment
export const renewSubscription = async (paymentMethodId: string): Promise<{
  success: boolean;
  payment_intent_id: string;
  subscription_extended_until: string;
  message: string;
}> => {
  try {
    const response = await api.post('/api/payments/renew-subscription', {
      paymentMethodId
    });
    return response.data;
  } catch (error: any) {
    console.error('Renew subscription error:', error);
    throw new Error(error.response?.data?.error || 'Failed to renew subscription');
  }
};

// DEPRECATED: Convert manual user to Stripe subscription after successful payment
// This function is kept for backward compatibility but should not be used in new code
export const convertToStripeSubscription = async (paymentMethodId: string): Promise<{
  success: boolean;
  message: string;
  subscription: {
    id: string;
    status: string;
    subscriptionEndDate: string;
    daysRemaining: number;
    subscriptionType: string;
    nextPaymentDate: string;
    amount: number;
  };
}> => {
  try {
    console.warn('⚠️ convertToStripeSubscription is deprecated. Use renewSubscription instead.');
    const response = await api.post('/api/payments/convert-to-stripe', {
      paymentMethodId
    });
    return response.data;
  } catch (error: any) {
    console.error('Convert to Stripe subscription error:', error);
    throw new Error(error.response?.data?.error || 'Failed to create subscription');
  }
};

/**
 * Update user AI group (admin only)
 */
export const updateUserAiGroup = async (userId: string, aiGroup: 'noai' | 'vip' | 'ai'): Promise<void> => {
  try {
    console.log(`Updating user ${userId} AI group to: ${aiGroup}`);
    const response = await api.put(`/api/users/${userId}/ai-group`, { aiGroup });
    console.log('AI group updated successfully:', response.data);
  } catch (error: any) {
    console.error('Update user AI group error:', error);
    throw new Error(error.response?.data?.message || 'Failed to update user AI group');
  }
};

/**
 * Get users by AI group (admin only)
 */
export const getUsersByGroup = async (group: 'all' | 'noai' | 'vip' | 'ai'): Promise<AuthUser[]> => {
  try {
    console.log(`Fetching users for group: ${group}`);
    const response = await api.get(`/api/users/by-group/${group}`);
    console.log(`Retrieved ${response.data.length} users for group: ${group}`);

    // Convert mongodb _id to id (same as other functions)
    return response.data.map((user: any) => ({
      ...user,
      id: user.id || user._id
    }));
  } catch (error: any) {
    console.error('Get users by group error:', error);
    throw new Error(error.response?.data?.message || 'Failed to get users by group');
  }
};

/**
 * Get the current global subscription price from SiteSettings.
 * This is a public endpoint — no auth required.
 */
export const getSubscriptionPrice = async (): Promise<{
  subscriptionPrice: number;
  subscriptionCurrency: string;
  promoEnabled: boolean;
  promoMonths: number;
  promoPrice: number;
}> => {
  try {
    const response = await api.get('/api/settings/subscription-price');
    return response.data;
  } catch (error: any) {
    console.error('Get subscription price error:', error);
    // Return default if fetch fails
    return {
      subscriptionPrice: 115.00,
      subscriptionCurrency: 'usd',
      promoEnabled: false,
      promoMonths: 3,
      promoPrice: 300.00,
    };
  }
};

/**
 * Update the global subscription price and promo settings (admin only).
 */
export const updateSubscriptionPrice = async (
  subscriptionPrice: number,
  subscriptionCurrency?: string,
  promoSettings?: {
    promoEnabled: boolean;
    promoMonths: number;
    promoPrice: number;
  }
): Promise<{
  message: string;
  subscriptionPrice: number;
  subscriptionCurrency: string;
  promoEnabled: boolean;
  promoMonths: number;
  promoPrice: number;
}> => {
  try {
    const response = await api.put('/api/settings/subscription-price', {
      subscriptionPrice,
      subscriptionCurrency: subscriptionCurrency || 'usd',
      ...(promoSettings && {
        promoEnabled: promoSettings.promoEnabled,
        promoMonths: promoSettings.promoMonths,
        promoPrice: promoSettings.promoPrice,
      }),
    });
    return response.data;
  } catch (error: any) {
    console.error('Update subscription price error:', error);
    throw new Error(error.response?.data?.error || 'Failed to update subscription price');
  }
};
