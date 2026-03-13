import React, { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import InputField from '../components/InputField';
import Footer from '../components/Footer';
import GymMotionGraphics from '../components/GymMotionGraphics';
import StripePaymentModal from '../components/StripePaymentModal';
import { getSubscriptionPrice } from '../services/authService';
import api from '../services/api';

const Register: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | ''>('');
  const [adminCode, setAdminCode] = useState('');
  const [showAdminField, setShowAdminField] = useState(false);
  const [adminVerified, setAdminVerified] = useState(false);
  const [adminVerifying, setAdminVerifying] = useState(false);
  const [adminVerifyError, setAdminVerifyError] = useState('');
  const [formErrors, setFormErrors] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    gender: '',
    adminCode: '',
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [registrationData, setRegistrationData] = useState<any>(null);
  const [subscriptionAmount, setSubscriptionAmount] = useState(11500); // Default, will be fetched

  // Promo state
  const [promoEnabled, setPromoEnabled] = useState(false);
  const [promoMonths, setPromoMonths] = useState(3);
  const [promoPrice, setPromoPrice] = useState(300);
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'promo'>('monthly');

  const { register, error, isAuthenticated, user, clearError, isLoading } = useAuth();

  useEffect(() => {
    // Clear any previous auth errors when component mounts
    clearError();

    // Set page title
    document.title = 'Register - Coach OS';

    // Fetch the current subscription price and promo settings
    getSubscriptionPrice().then((data) => {
      setSubscriptionAmount(Math.round(data.subscriptionPrice * 100)); // Convert to cents
      setPromoEnabled(data.promoEnabled);
      setPromoMonths(data.promoMonths);
      setPromoPrice(data.promoPrice);
    });
  }, [clearError]);

  // If already logged in, redirect to appropriate dashboard
  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/user'} replace />;
  }

  const validateForm = (): boolean => {
    const errors = {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      gender: '',
      adminCode: '',
    };
    let isValid = true;

    if (!name.trim()) {
      errors.name = 'Name is required';
      isValid = false;
    }

    if (!email.trim()) {
      errors.email = 'Email is required';
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Email is invalid';
      isValid = false;
    }

    if (!password) {
      errors.password = 'Password is required';
      isValid = false;
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
      isValid = false;
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }

    if (!gender) {
      errors.gender = 'Gender is required';
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleVerifyAdminCode = async () => {
    if (!adminCode.trim()) {
      setAdminVerifyError('Please enter an admin code');
      return;
    }
    setAdminVerifying(true);
    setAdminVerifyError('');
    try {
      const response = await api.post('/api/auth/verify-admin-code', { adminCode });
      if (response.data.valid) {
        setAdminVerified(true);
        setAdminVerifyError('');
      }
    } catch (err: any) {
      setAdminVerified(false);
      setAdminVerifyError(err.response?.data?.message || 'Invalid admin code');
    } finally {
      setAdminVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      if (adminVerified) {
        // Admin registration - skip payment entirely
        try {
          await register({ name, email, password, confirmPassword, gender, adminCode });
        } catch (error) {
          console.error('Admin registration failed:', error);
        }
      } else {
        // Regular user - show payment modal
        setRegistrationData({ name, email, password, confirmPassword, gender, adminCode });
        setShowPaymentModal(true);
      }
    }
  };

  const handlePaymentSuccess = async (paymentMethodId: string) => {
    try {
      // Include payment method ID and plan type in registration
      await register({
        ...registrationData,
        paymentMethodId,
        planType: selectedPlan,
      });
      setShowPaymentModal(false);
      // AuthContext will handle navigation automatically after successful registration
    } catch (error) {
      console.error('Registration failed after payment:', error);
      // Keep the modal open if registration fails so user can try again
    }
  };

  const handlePaymentError = (error: string) => {
    alert(`Payment failed: ${error}`);
  };

  const handleClosePaymentModal = () => {
    setShowPaymentModal(false);
    setRegistrationData(null);
  };

  const toggleAdminField = () => {
    setShowAdminField(!showAdminField);
    if (!showAdminField) {
      setAdminCode('');
      setAdminVerified(false);
      setAdminVerifyError('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
      {/* Animated gym motion graphics background */}
      <GymMotionGraphics />

      {/* Overlay gradient for better readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-blue-900/20 via-transparent to-blue-600/20"></div>

      <div className="flex-grow flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative z-10">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <img
              src="/icons/logo.png"
              alt="Coach OS Logo"
              className="h-20 w-auto drop-shadow-lg"
              loading="lazy"
            />
          </div>
          <h2 className="mt-8 text-center text-4xl font-extrabold text-white drop-shadow-lg">
            Join Coach OS
          </h2>
          <p className="mt-3 text-center text-lg text-blue-100 drop-shadow-md max-w-sm mx-auto">
            Create your account or{' '}
            <Link to="/login" className="font-semibold text-white hover:text-blue-200 underline decoration-2 underline-offset-2 transition-colors duration-200">
              sign in to existing account
            </Link>
          </p>
        </div>

        <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white/95 backdrop-blur-lg py-10 px-6 shadow-2xl sm:rounded-2xl sm:px-12 border border-white/20">
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg relative" role="alert">
                <span className="block sm:inline">{error}</span>
              </div>
            )}

            <form className="space-y-6" onSubmit={handleSubmit}>
              <InputField
                id="name"
                label="Full Name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={formErrors.name}
                placeholder="John Doe"
                required
              />

              <InputField
                id="email"
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={formErrors.email}
                placeholder="your@email.com"
                required
              />

              <div className="space-y-1">
                <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
                  Gender *
                </label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | '')}
                  className={`block w-full px-3 py-2 border ${formErrors.gender ? 'border-red-300' : 'border-gray-300'
                    } rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  required
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
                {formErrors.gender && (
                  <p className="text-red-600 text-sm">{formErrors.gender}</p>
                )}
              </div>

              <InputField
                id="password"
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={formErrors.password}
                placeholder="Your password"
                required
              />

              <InputField
                id="confirmPassword"
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={formErrors.confirmPassword}
                placeholder="Confirm your password"
                required
              />

              <div className="flex items-center mb-4">
                <input
                  id="showAdminField"
                  type="checkbox"
                  checked={showAdminField}
                  onChange={toggleAdminField}
                  className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="showAdminField" className="ml-2 text-sm font-medium text-gray-700">
                  I have an admin code
                </label>
              </div>

              {showAdminField && (
                <div>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <InputField
                        id="adminCode"
                        label="Admin Code"
                        type="password"
                        value={adminCode}
                        onChange={(e) => {
                          setAdminCode(e.target.value);
                          if (adminVerified) {
                            setAdminVerified(false);
                            setAdminVerifyError('');
                          }
                        }}
                        error={formErrors.adminCode}
                        placeholder="Enter admin code"
                        required={false}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyAdminCode}
                      disabled={adminVerifying || adminVerified || !adminCode.trim()}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition duration-200 whitespace-nowrap ${adminVerified
                        ? 'bg-green-500 text-white cursor-default'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                    >
                      {adminVerifying ? (
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : adminVerified ? (
                        '✓ Verified'
                      ) : (
                        'Verify'
                      )}
                    </button>
                  </div>
                  {adminVerifyError && (
                    <p className="text-red-600 text-sm mt-1">{adminVerifyError}</p>
                  )}
                  {adminVerified && (
                    <p className="text-green-600 text-sm mt-1 font-medium">✓ Admin code verified. You can register without payment.</p>
                  )}
                </div>
              )}

              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition duration-300 transform hover:scale-105"
                >
                  {isLoading ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </span>
                  ) : (
                    adminVerified ? 'Register as Admin' : 'Proceed to Payment'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="relative z-10">
        <Footer />
      </div>

      {/* Stripe Payment Modal */}
      <StripePaymentModal
        isOpen={showPaymentModal}
        onClose={handleClosePaymentModal}
        onPaymentSuccess={handlePaymentSuccess}
        onPaymentError={handlePaymentError}
        amount={subscriptionAmount}
        customerEmail={email}
        promoEnabled={promoEnabled}
        promoMonths={promoMonths}
        promoPrice={promoPrice}
        selectedPlan={selectedPlan}
        onPlanChange={setSelectedPlan}
      />
    </div>
  );
};

export default Register;