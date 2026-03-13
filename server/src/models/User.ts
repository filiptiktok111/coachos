import mongoose, { Schema, Document, Types } from 'mongoose';
import bcrypt from 'bcrypt';

// Measurement schema for tracking physical progress
export interface IMeasurement {
  date: Date;
  weight: number;
  chest: number;
  biceps: number;
  waist?: number;
}

const MeasurementSchema = new Schema<IMeasurement>({
  date: { type: Date, required: true },
  weight: { type: Number, required: true },
  chest: { type: Number, required: true },
  biceps: { type: Number, required: true },
  waist: { type: Number, required: false, default: 0 },
});

// Progress photo schema
export interface IProgressPhoto {
  date: Date;
  frontView: string;
  sideView: string;
  backView: string;
}

const ProgressPhotoSchema = new Schema<IProgressPhoto>({
  date: { type: Date, required: true },
  frontView: { type: String, required: true },
  sideView: { type: String, required: true },
  backView: { type: String, required: true },
});

// Fitness goals schema
export interface IFitnessGoals {
  goal: string;
  trainingDays: number;
  currentDiet: string;
  currentWorkout: string;
  allergies: string;
}

const FitnessGoalsSchema = new Schema<IFitnessGoals>({
  goal: { type: String, trim: true },
  trainingDays: { type: Number, min: 1, max: 7, default: 3 },
  currentDiet: { type: String, trim: true },
  currentWorkout: { type: String, trim: true },
  allergies: { type: String, trim: true },
});

// User interface
export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  gender?: 'Male' | 'Female';
  role: 'user' | 'admin';
  registrationDate: Date;
  stripeCustomerId?: string;
  workoutPlan?: string;
  mealPlan?: string;
  supplementPlan?: string;
  measurements?: IMeasurement[];
  progressPhotos?: IProgressPhoto[];
  fitnessGoals?: IFitnessGoals;
  // AI Group assignment for chat assistance
  aiGroup?: 'noai' | 'vip' | 'ai';
  aiGroupAssignedBy?: Types.ObjectId;
  aiGroupAssignedAt?: Date;
  // Subscription management fields
  subscriptionEndDate?: Date;
  subscriptionStatus?: 'active' | 'expired' | 'trial' | 'cancelled';
  subscriptionType?: 'stripe' | 'manual';
  subscriptionPrice?: number;
  subscriptionCurrency?: string;
  stripeSubscriptionId?: string;
  cancelAtPeriodEnd?: boolean;
  cancelledAt?: Date;
  pushSubscriptions?: any[];
  // Email verification
  emailVerified: boolean;
  verificationToken?: string;
  verificationTokenExpires?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

// User schema definition
const UserSchema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  gender: { type: String, enum: ['Male', 'Female'], default: null },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  registrationDate: { type: Date, default: Date.now },
  stripeCustomerId: { type: String, default: null },
  workoutPlan: { type: String, default: '' },
  mealPlan: { type: String, default: '' },
  supplementPlan: { type: String, default: '' },
  measurements: [MeasurementSchema],
  progressPhotos: [ProgressPhotoSchema],
  fitnessGoals: FitnessGoalsSchema,
  // AI Group assignment for chat assistance
  aiGroup: { type: String, enum: ['noai', 'vip', 'ai'], default: 'noai' },
  aiGroupAssignedBy: { type: Types.ObjectId, ref: 'User' },
  aiGroupAssignedAt: { type: Date },
  // Subscription management fields
  subscriptionEndDate: { type: Date, default: null },
  subscriptionStatus: { type: String, enum: ['active', 'expired', 'trial', 'cancelled'], default: 'trial' },
  subscriptionType: { type: String, enum: ['stripe', 'manual'], default: 'manual' },
  subscriptionPrice: { type: Number, default: 115.00 }, // Default $115.00 in USD
  subscriptionCurrency: { type: String, default: 'usd' },
  stripeSubscriptionId: { type: String, default: null },
  cancelAtPeriodEnd: { type: Boolean, default: false },
  cancelledAt: { type: Date, default: null },
  pushSubscriptions: { type: [Schema.Types.Mixed], default: [] },
  // Email verification
  emailVerified: { type: Boolean, default: false },
  verificationToken: { type: String, default: null },
  verificationTokenExpires: { type: Date, default: null },
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  const user = this;

  // Only hash the password if it's modified or new
  if (!user.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// 🚀 OPTIMIZATION: Database indexes for faster user queries
// Compound index for admin dashboard queries (role + registration date)
UserSchema.index({ role: 1, registrationDate: -1 });

// Index for AI group filtering
UserSchema.index({ aiGroup: 1, aiGroupAssignedAt: -1 });

// Index for subscription queries
UserSchema.index({ subscriptionStatus: 1, subscriptionEndDate: 1 });

// Email index is automatically created by unique: true, no need to duplicate it
// Removed: UserSchema.index({ email: 1 }); - This was causing the duplicate index warning

// Text index for user search functionality
UserSchema.index({ name: 'text', email: 'text' });

export default mongoose.model<IUser>('User', UserSchema); 