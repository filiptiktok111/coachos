import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import AdminBottomNav from '../components/AdminBottomNav';
import BottomNav from '../components/BottomNav';
import { User, Save, AlertCircle, Check, DollarSign, PlayCircle, X } from 'lucide-react';
import { FitnessGoals } from '../types';
import { updateUserProfile, getSubscriptionPrice, updateSubscriptionPrice } from '../services/authService';
import api from '../services/api';

// Key for storing form data in sessionStorage
const FORM_STORAGE_KEY = 'profile_form_data';

const ProfilePage: React.FC = () => {
  const { user, refreshUserData } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [fitnessGoals, setFitnessGoals] = useState<FitnessGoals>({
    goal: '',
    trainingDays: 3,
    currentDiet: '',
    currentWorkout: '',
    allergies: ''
  });

  // Password change modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showUserGuide, setShowUserGuide] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Mobile detection for bottom nav
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Admin subscription price management
  const [globalPrice, setGlobalPrice] = useState('');
  const [globalPriceLoading, setGlobalPriceLoading] = useState(false);
  const [globalPriceSuccess, setGlobalPriceSuccess] = useState<string | null>(null);
  const [globalPriceError, setGlobalPriceError] = useState<string | null>(null);

  // Admin promo settings
  const [promoEnabled, setPromoEnabled] = useState(false);
  const [promoMonths, setPromoMonths] = useState('3');
  const [promoPrice, setPromoPrice] = useState('300.00');

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load form data from sessionStorage when component mounts
  useEffect(() => {
    const savedFormData = sessionStorage.getItem(FORM_STORAGE_KEY);
    if (savedFormData) {
      try {
        const parsedData = JSON.parse(savedFormData);
        setName(parsedData.name || '');
        setEmail(parsedData.email || '');
        setGender(parsedData.gender || '');
        setFitnessGoals(parsedData.fitnessGoals || {
          goal: '',
          trainingDays: 3,
          currentDiet: '',
          currentWorkout: '',
          allergies: ''
        });
        console.log('Loaded form data from session storage:', parsedData);
      } catch (err) {
        console.error('Error parsing saved form data:', err);
      }
    }
  }, []);

  // Update form data when user data changes but prioritize existing form data
  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    console.log('User data changed, updating form fields:', user);

    // Get saved form data
    const savedFormData = sessionStorage.getItem(FORM_STORAGE_KEY);
    const parsedFormData = savedFormData ? JSON.parse(savedFormData) : null;

    // If we have saved form data, prioritize it
    if (parsedFormData) {
      // Already loaded in previous useEffect
      return;
    }

    // Otherwise, use user data from context
    setName(user.name || '');
    setEmail(user.email || '');
    setGender(user.gender || '');

    if (user.fitnessGoals) {
      setFitnessGoals({
        goal: user.fitnessGoals.goal || '',
        trainingDays: user.fitnessGoals.trainingDays || 3,
        currentDiet: user.fitnessGoals.currentDiet || '',
        currentWorkout: user.fitnessGoals.currentWorkout || '',
        allergies: user.fitnessGoals.allergies || ''
      });
    }
  }, [user, navigate]);

  // Fetch global subscription price and promo settings for admin
  useEffect(() => {
    if (user?.role === 'admin') {
      getSubscriptionPrice().then((data) => {
        setGlobalPrice(data.subscriptionPrice.toFixed(2));
        setPromoEnabled(data.promoEnabled);
        setPromoMonths(String(data.promoMonths));
        setPromoPrice(data.promoPrice.toFixed(2));
      });
    }
  }, [user]);

  const handleGlobalPriceSave = async () => {
    const price = parseFloat(globalPrice);
    if (isNaN(price) || price < 1.00) {
      setGlobalPriceError('Price must be at least $1.00');
      return;
    }

    // Validate promo fields if enabled
    if (promoEnabled) {
      const pMonths = parseInt(promoMonths);
      const pPrice = parseFloat(promoPrice);
      if (!pMonths || pMonths < 2) {
        setGlobalPriceError('Promo duration must be at least 2 months');
        return;
      }
      if (isNaN(pPrice) || pPrice < 1.00) {
        setGlobalPriceError('Promo price must be at least $1.00');
        return;
      }
    }

    setGlobalPriceLoading(true);
    setGlobalPriceError(null);
    setGlobalPriceSuccess(null);

    try {
      const result = await updateSubscriptionPrice(price, 'usd', {
        promoEnabled,
        promoMonths: parseInt(promoMonths),
        promoPrice: parseFloat(promoPrice),
      });
      setGlobalPrice(result.subscriptionPrice.toFixed(2));
      setPromoEnabled(result.promoEnabled);
      setPromoMonths(String(result.promoMonths));
      setPromoPrice(result.promoPrice.toFixed(2));
      setGlobalPriceSuccess('Subscription settings updated successfully');
      setTimeout(() => setGlobalPriceSuccess(null), 5000);
    } catch (err: any) {
      setGlobalPriceError(err.message || 'Failed to update subscription settings');
    } finally {
      setGlobalPriceLoading(false);
    }
  };

  // Save form data to sessionStorage whenever it changes
  useEffect(() => {
    if (name || email || fitnessGoals.currentDiet || fitnessGoals.currentWorkout || fitnessGoals.allergies) {
      const formData = {
        name,
        email,
        gender,
        fitnessGoals
      };
      sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(formData));
      console.log('Saved form data to session storage:', formData);
    }
  }, [name, email, gender, fitnessGoals]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Clear any existing success message
      if (success) {
        setSuccess(null);
      }

      // Create update payload with current form data, ensuring all fields are included
      const updateData = {
        name,
        email,
        gender,
        fitnessGoals: {
          goal: fitnessGoals.goal,
          trainingDays: fitnessGoals.trainingDays,
          currentDiet: fitnessGoals.currentDiet,
          currentWorkout: fitnessGoals.currentWorkout,
          allergies: fitnessGoals.allergies
        }
      };

      // Log each field to verify data
      console.log('Submitting profile data with these specific fields:');
      console.log('- Name:', name);
      console.log('- Email:', email);
      console.log('- Gender:', gender);
      console.log('- Fitness Goal:', fitnessGoals.goal);
      console.log('- Training Days:', fitnessGoals.trainingDays);
      console.log('- Current Diet:', fitnessGoals.currentDiet);
      console.log('- Current Workout:', fitnessGoals.currentWorkout);
      console.log('- Allergies:', fitnessGoals.allergies);
      console.log('Complete payload:', JSON.stringify(updateData, null, 2));

      // Send update to API and get the updated user data
      await updateUserProfile(user.id, updateData);

      // Also update sessionStorage with latest data
      sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(updateData));

      // Don't reset form data - keep what the user entered
      // This ensures the data stays visible in the text boxes

      // Show success message
      setSuccess('Profile updated successfully!');

      // Auto-hide success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      setError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Password change functions
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    // Validate passwords
    if (passwordData.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (!passwordData.currentPassword) {
      setPasswordError('Current password is required');
      return;
    }

    try {
      setPasswordLoading(true);
      setPasswordError(null);

      // Use the configured API service instead of direct fetch
      await api.put('/api/users/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });

      // Reset form and close modal
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setShowPasswordModal(false);

      // Show success message
      setSuccess('Password changed successfully!');
      setTimeout(() => setSuccess(null), 3000);

    } catch (err: any) {
      console.error('Failed to change password:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to change password. Please try again.';
      setPasswordError(errorMessage);
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleClosePasswordModal = () => {
    setShowPasswordModal(false);
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setPasswordError(null);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
      <Header />

      <main className="container mx-auto py-8 px-4 sm:px-6 flex-grow">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
            <div className="p-6 border-b border-gray-200">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <User className="h-6 w-6 mr-2 text-blue-600" />
                My Profile
              </h1>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              {error && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative flex items-center">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  {error}
                </div>
              )}

              {success && (
                <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded relative flex items-center">
                  <Check className="h-5 w-5 mr-2" />
                  {success}
                </div>
              )}

              <div className="mb-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  Personal Information
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">
                      Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(true)}
                    className="inline-flex items-center px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Change Password
                  </button>
                </div>
              </div>

              {/* Gender section - only for regular users */}
              {user.role !== 'admin' && (
                <div className="mb-8">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Gender
                  </h2>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-gray-700 font-medium mb-2">
                        Gender
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | '')}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select a gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Fitness Questionnaire section - only for regular users */}
              {user.role !== 'admin' && (
                <div className="mb-8">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Fitness Questionnaire
                  </h2>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-gray-700 font-medium mb-2">
                        What is your primary fitness goal?
                      </label>
                      <select
                        value={fitnessGoals.goal}
                        onChange={(e) => setFitnessGoals({ ...fitnessGoals, goal: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select a goal</option>
                        <option value="Weight Loss">Weight Loss</option>
                        <option value="Muscle Building">Muscle Building</option>
                        <option value="Strength Gain">Strength Gain</option>
                        <option value="Endurance">Endurance</option>
                        <option value="Flexibility">Flexibility</option>
                        <option value="Overall Health">Overall Health</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-gray-700 font-medium mb-2">
                        How many days per week do you train?
                      </label>
                      <select
                        value={fitnessGoals.trainingDays}
                        onChange={(e) => setFitnessGoals({ ...fitnessGoals, trainingDays: parseInt(e.target.value) })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="1">1 day</option>
                        <option value="2">2 days</option>
                        <option value="3">3 days</option>
                        <option value="4">4 days</option>
                        <option value="5">5 days</option>
                        <option value="6">6 days</option>
                        <option value="7">7 days</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-gray-700 font-medium mb-2">
                        Describe your current diet plan
                      </label>
                      <textarea
                        value={fitnessGoals.currentDiet}
                        onChange={(e) => setFitnessGoals({ ...fitnessGoals, currentDiet: e.target.value })}
                        rows={4}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Provide details about your current eating habits, meal frequency, etc."
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-gray-700 font-medium mb-2">
                        Describe your current workout routine
                      </label>
                      <textarea
                        value={fitnessGoals.currentWorkout}
                        onChange={(e) => setFitnessGoals({ ...fitnessGoals, currentWorkout: e.target.value })}
                        rows={4}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Provide details about your current exercises, duration, intensity, etc."
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-gray-700 font-medium mb-2">
                        Do you have any food allergies or dietary restrictions?
                      </label>
                      <textarea
                        value={fitnessGoals.allergies}
                        onChange={(e) => setFitnessGoals({ ...fitnessGoals, allergies: e.target.value })}
                        rows={3}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="List any allergies or restrictions (or type 'None' if not applicable)"
                      ></textarea>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center">
                {user.role !== 'admin' ? (
                  <button
                    type="button"
                    onClick={() => setShowUserGuide(true)}
                    className="inline-flex items-center px-4 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg font-medium hover:opacity-90 transition"
                  >
                    <PlayCircle className="h-5 w-5 mr-2" />
                    User Guide
                  </button>
                ) : (
                  <div />
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition flex items-center disabled:opacity-50"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                  ) : (
                    <Save className="h-5 w-5 mr-2" />
                  )}
                  Save Profile
                </button>
              </div>
            </form>
          </div>

          {/* Admin Subscription Settings */}
          {user.role === 'admin' && (
            <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                  <DollarSign className="h-5 w-5 mr-2 text-green-600" />
                  Subscription Settings
                </h2>
                <p className="text-sm text-gray-500 mt-1">Set the global subscription price for new registrations</p>
              </div>

              <div className="p-6">
                {globalPriceError && (
                  <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                    {globalPriceError}
                  </div>
                )}

                {globalPriceSuccess && (
                  <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center">
                    <Check className="h-5 w-5 mr-2 flex-shrink-0" />
                    {globalPriceSuccess}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
                  <div className="flex-1 w-full sm:w-auto">
                    <label className="block text-gray-700 font-medium mb-2">
                      Monthly Subscription Price (USD)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
                      <input
                        type="number"
                        value={globalPrice}
                        onChange={(e) => {
                          setGlobalPrice(e.target.value);
                          setGlobalPriceError(null);
                        }}
                        className="w-full border border-gray-300 rounded-lg pl-8 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="115.00"
                        min="1.00"
                        step="0.01"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">This price applies to new registrations and renewals (unless a per-client price is set)</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleGlobalPriceSave}
                    disabled={globalPriceLoading}
                    className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-6 py-2.5 rounded-lg font-medium hover:opacity-90 transition flex items-center disabled:opacity-50 whitespace-nowrap"
                  >
                    {globalPriceLoading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Settings
                  </button>
                </div>

                {/* Promo Offer Settings */}
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">Promo Offer</h3>
                      <p className="text-xs text-gray-500">Offer a multi-month package at a discounted price during registration</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPromoEnabled(!promoEnabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${promoEnabled ? 'bg-green-500' : 'bg-gray-300'
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${promoEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                      />
                    </button>
                  </div>

                  {promoEnabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                      <div>
                        <label className="block text-gray-700 font-medium mb-2">
                          Duration (months)
                        </label>
                        <input
                          type="number"
                          value={promoMonths}
                          onChange={(e) => {
                            setPromoMonths(e.target.value);
                            setGlobalPriceError(null);
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                          placeholder="3"
                          min="2"
                          step="1"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-700 font-medium mb-2">
                          Promo Price (USD)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
                          <input
                            type="number"
                            value={promoPrice}
                            onChange={(e) => {
                              setPromoPrice(e.target.value);
                              setGlobalPriceError(null);
                            }}
                            className="w-full border border-gray-300 rounded-lg pl-8 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="300.00"
                            min="1.00"
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-xs text-gray-600">
                          💡 Users will see: <strong>"{promoMonths} Months — ${parseFloat(promoPrice || '0').toFixed(2)} total"</strong> during registration.
                          {parseFloat(globalPrice) > 0 && parseInt(promoMonths) > 0 && parseFloat(promoPrice) > 0 && (
                            <span className="text-green-700 font-medium">
                              {' '}Saves {Math.round((1 - parseFloat(promoPrice) / (parseFloat(globalPrice) * parseInt(promoMonths))) * 100)}% vs monthly.
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Desktop Footer */}
      <div className="hidden md:block">
        <Footer />
      </div>

      {/* Mobile Bottom Navigation */}
      {isMobile && user && (
        user.role === 'admin' ? (
          <AdminBottomNav
            activeTab="profile"
            onTabChange={(tab) => {
              if (tab !== 'profile') {
                // Pass the clicked tab in state so AdminDashboard knows which tab to show
                navigate('/admin', { state: { activeTab: tab } });
              }
            }}
          />
        ) : (
          <BottomNav
            activeTab="profile"
            onTabChange={(tab) => {
              if (tab !== 'profile') {
                // Pass the clicked tab in state so UserDashboard knows which tab to show
                navigate('/user', { state: { activeTab: tab } });
              }
            }}
          />
        )
      )}

      {/* Add padding at bottom for mobile nav */}
      {isMobile && <div className="pb-20" />}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all">
            {/* Header */}
            <div className="bg-gradient-to-r from-gray-600 to-gray-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between text-white">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/20 rounded-full">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Change Password</h2>
                    <p className="text-gray-200 text-sm">Update your account password</p>
                  </div>
                </div>
                <button
                  onClick={handleClosePasswordModal}
                  className="p-1 hover:bg-white/20 rounded-full transition-colors"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <form onSubmit={handlePasswordChange} className="p-6">
              {passwordError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">{passwordError}</p>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter your current password"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter your new password"
                  />
                  <p className="text-xs text-gray-500 mt-1">Password must be at least 6 characters long</p>
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Confirm your new password"
                  />
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  type="button"
                  onClick={handleClosePasswordModal}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  disabled={passwordLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="flex-1 px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium disabled:opacity-50 flex items-center justify-center"
                >
                  {passwordLoading ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Changing...
                    </span>
                  ) : (
                    'Change Password'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Guide Video Modal */}
      {showUserGuide && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-6">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 px-4 sm:px-6 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-3 text-white">
                <PlayCircle className="h-6 w-6" />
                <h2 className="text-lg sm:text-xl font-bold">User Guide</h2>
              </div>
              <button
                onClick={() => setShowUserGuide(false)}
                className="p-1 hover:bg-white/20 rounded-full transition-colors text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-3 sm:p-6">
              <video
                controls
                autoPlay
                className="w-full rounded-lg"
                src="https://res.cloudinary.com/bozidar/video/upload/v1772671132/UserGuide._1_plannr.mp4"
              >
                Your browser does not support the video tag.
              </video>
              <p className="text-center text-gray-500 text-sm mt-3">Learn how to use the platform with this quick guide</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage; 