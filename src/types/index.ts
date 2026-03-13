export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  gender?: 'Male' | 'Female';
  role: 'user' | 'admin';
  registrationDate: string;
  workoutPlan?: string;
  mealPlan?: string;
  supplementPlan?: string;
  measurements?: UserMeasurements[];
  progressPhotos?: ProgressPhotos[];
  fitnessGoals?: FitnessGoals;
  // AI Group assignment for chat assistance
  aiGroup?: 'noai' | 'vip' | 'ai';
  aiGroupAssignedBy?: string;
  aiGroupAssignedAt?: string;
  // Subscription management fields
  subscriptionEndDate?: string;
  subscriptionStatus?: 'active' | 'expired' | 'trial';
  subscriptionType?: 'stripe' | 'manual';
  stripeCustomerId?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  gender?: 'Male' | 'Female';
  role: 'user' | 'admin';
  workoutPlan?: string;
  mealPlan?: string;
  supplementPlan?: string;
  measurements?: UserMeasurements[];
  progressPhotos?: ProgressPhotos[];
  fitnessGoals?: FitnessGoals;
  // AI Group assignment for chat assistance
  aiGroup?: 'noai' | 'vip' | 'ai';
  aiGroupAssignedBy?: string;
  aiGroupAssignedAt?: string;
  // Subscription management fields
  subscriptionEndDate?: string;
  subscriptionStatus?: 'active' | 'expired' | 'trial';
  subscriptionType?: 'stripe' | 'manual';
  stripeCustomerId?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  gender?: 'Male' | 'Female';
  adminCode?: string;
  paymentMethodId?: string;
  planType?: 'monthly' | 'promo';
}

export interface PlanUpdateData {
  userId: string;
  planType: 'workout' | 'meal' | 'supplement';
  planContent: string;
}

export interface UserMeasurements {
  date: string;
  weight: number;
  chest: number;
  biceps: number;
  waist?: number;
}

export interface ProgressPhotos {
  date: string;
  frontView: string;
  sideView: string;
  backView: string;
}

export interface Message {
  _id: string;
  sender: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  recipient: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  content: string;
  read: boolean;
  createdAt: string;
}

export interface ChatContact {
  _id: string;
  name: string;
  email: string;
  role: string;
  unreadCount: number;
  aiGroup?: 'noai' | 'vip' | 'ai';
}

export interface FitnessGoals {
  goal: string;
  trainingDays: number;
  currentDiet: string;
  currentWorkout: string;
  allergies: string;
}

// Notification types
export type NotificationType = 'plan_update' | 'feedback_received' | 'profile_update' | 'new_user_registration';
export type PlanType = 'workout' | 'meal' | 'supplement' | 'profile' | 'registration';