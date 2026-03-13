import React, { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import InputField from '../components/InputField';
import Footer from '../components/Footer';
import GymMotionGraphics from '../components/GymMotionGraphics';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState({ email: '', password: '' });

  const { login, error, isAuthenticated, user, clearError, isLoading } = useAuth();

  useEffect(() => {
    // Clear any previous auth errors when component mounts
    clearError();

    // Set page title
    document.title = 'Login - Coach OS';
  }, [clearError]);

  // If already logged in, redirect to appropriate dashboard
  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/user'} replace />;
  }

  const validateForm = (): boolean => {
    const errors = {
      email: '',
      password: '',
    };
    let isValid = true;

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
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      await login({ email, password });
    }
  };

  return (
    <div className="h-screen flex flex-col relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 overflow-hidden">
      {/* Animated gym motion graphics background */}
      <GymMotionGraphics />

      {/* Overlay gradient for better readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-blue-900/20 via-transparent to-blue-600/20"></div>

      <div className="flex-1 flex flex-col justify-center py-4 sm:px-6 lg:px-8 relative z-10 min-h-0">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <div className="animate-[wobble3d_3s_ease-in-out_infinite]" style={{
              perspective: '1000px',
              transformStyle: 'preserve-3d'
            }}>
              <img
                src="/icons/logo.png"
                alt="Coach OS Logo"
                className="h-24 w-24 drop-shadow-2xl"
                style={{
                  filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.3))'
                }}
              />
            </div>
          </div>
          <h2 className="mt-4 text-center text-3xl font-extrabold text-white drop-shadow-lg">
            Welcome to Coach OS
          </h2>
          <p className="mt-2 text-center text-base text-blue-100 drop-shadow-md max-w-sm mx-auto">
            Sign in to your account or{' '}
            <Link to="/register" className="font-semibold text-white hover:text-blue-200 underline decoration-2 underline-offset-2 transition-colors duration-200">
              create a new account
            </Link>
          </p>
        </div>

        <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white/95 backdrop-blur-lg py-6 px-6 shadow-2xl sm:rounded-2xl sm:px-8 border border-white/20">
            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg relative" role="alert">
                <span className="block sm:inline">{error}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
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

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                    Remember me
                  </label>
                </div>

                <div className="text-sm">
                  <a href="#" className="font-medium text-blue-600 hover:text-blue-500 transition-colors duration-200">
                    Forgot your password?
                  </a>
                </div>
              </div>

              <div className="pt-2">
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
                      Signing in...
                    </span>
                  ) : (
                    'Sign in'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex-shrink-0">
        <Footer />
      </div>
    </div>
  );
};

export default Login;