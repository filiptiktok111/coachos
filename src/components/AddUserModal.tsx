import React, { useState, useEffect } from 'react';
import { X, UserPlus, Calendar, Mail, User, Lock, Save, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { getSubscriptionPrice } from '../services/authService';

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUserAdded: () => void;
}

const AddUserModal: React.FC<AddUserModalProps> = ({
  isOpen,
  onClose,
  onUserAdded
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    subscriptionEndDate: '',
    subscriptionPrice: '115.00',
    subscriptionCurrency: 'usd'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [defaultGlobalPrice, setDefaultGlobalPrice] = useState('115.00');
  const [formErrors, setFormErrors] = useState({
    name: '',
    email: '',
    password: '',
    subscriptionEndDate: '',
    subscriptionPrice: ''
  });

  const validateForm = () => {
    const errors = {
      name: '',
      email: '',
      password: '',
      subscriptionEndDate: '',
      subscriptionPrice: ''
    };

    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!emailRegex.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    if (!formData.subscriptionEndDate) {
      errors.subscriptionEndDate = 'Subscription end date is required';
    } else {
      const endDate = new Date(formData.subscriptionEndDate);
      const today = new Date();
      if (endDate <= today) {
        errors.subscriptionEndDate = 'Subscription end date must be in the future';
      }
    }

    const price = parseFloat(formData.subscriptionPrice);
    if (!formData.subscriptionPrice || isNaN(price)) {
      errors.subscriptionPrice = 'Price is required';
    } else if (price < 1.00) {
      errors.subscriptionPrice = 'Price must be at least $1.00';
    }

    setFormErrors(errors);
    return Object.values(errors).every(error => !error);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const userData = {
        ...formData,
        subscriptionPrice: parseFloat(formData.subscriptionPrice)
      };

      await api.post('/api/admin/users', userData);

      // Reset form
      setFormData({
        name: '',
        email: '',
        password: '',
        subscriptionEndDate: '',
        subscriptionPrice: defaultGlobalPrice,
        subscriptionCurrency: 'usd'
      });

      onUserAdded();
      onClose();
    } catch (error: any) {
      console.error('Error creating user:', error);
      setError(error.response?.data?.error || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error when user starts typing
    if (formErrors[field as keyof typeof formErrors]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  // Set default subscription end date to 1 month from now and fetch global price
  useEffect(() => {
    if (isOpen) {
      if (!formData.subscriptionEndDate) {
        const oneMonthFromNow = new Date();
        oneMonthFromNow.setMonth(oneMonthFromNow.getMonth() + 1);
        setFormData(prev => ({
          ...prev,
          subscriptionEndDate: oneMonthFromNow.toISOString().split('T')[0]
        }));
      }
      // Fetch the current global subscription price
      getSubscriptionPrice().then(({ subscriptionPrice }) => {
        const priceStr = subscriptionPrice.toFixed(2);
        setDefaultGlobalPrice(priceStr);
        setFormData(prev => ({
          ...prev,
          subscriptionPrice: priceStr
        }));
      });
    }
  }, [isOpen]);

  const formatPriceDisplay = (amount: string) => {
    const price = parseFloat(amount);
    if (isNaN(price)) return '$0.00';
    return `$${price.toFixed(2)}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto transform transition-all">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-t-2xl sticky top-0">
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white/20 rounded-full">
                <UserPlus className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Add New Client</h2>
                <p className="text-blue-100 text-sm">Create a new user account with custom subscription</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/20 rounded-full transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
                <p className="text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <User className="h-5 w-5 text-blue-600 mr-2" />
              Personal Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${formErrors.name ? 'border-red-300' : 'border-gray-300'
                    }`}
                  placeholder="Enter full name"
                />
                {formErrors.name && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${formErrors.email ? 'border-red-300' : 'border-gray-300'
                    }`}
                  placeholder="Enter email address"
                />
                {formErrors.email && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password *
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${formErrors.password ? 'border-red-300' : 'border-gray-300'
                  }`}
                placeholder="Enter password (min 6 characters)"
              />
              {formErrors.password && (
                <p className="text-red-500 text-xs mt-1">{formErrors.password}</p>
              )}
            </div>
          </div>

          {/* Subscription Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Calendar className="h-5 w-5 text-green-600 mr-2" />
              Subscription Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subscription End Date *
                </label>
                <input
                  type="date"
                  value={formData.subscriptionEndDate}
                  onChange={(e) => handleInputChange('subscriptionEndDate', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors ${formErrors.subscriptionEndDate ? 'border-red-300' : 'border-gray-300'
                    }`}
                  min={new Date().toISOString().split('T')[0]}
                />
                {formErrors.subscriptionEndDate && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.subscriptionEndDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Monthly Price *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={formData.subscriptionPrice}
                    onChange={(e) => handleInputChange('subscriptionPrice', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors ${formErrors.subscriptionPrice ? 'border-red-300' : 'border-gray-300'
                      }`}
                    placeholder="115.00"
                    min="1.00"
                    step="0.01"
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center text-sm text-gray-500">
                    dollars
                  </div>
                </div>
                <div className="flex justify-between items-center mt-1">
                  {formErrors.subscriptionPrice ? (
                    <p className="text-red-500 text-xs">{formErrors.subscriptionPrice}</p>
                  ) : (
                    <p className="text-gray-500 text-xs">Price in dollars (1.00 = $1.00)</p>
                  )}
                  <p className="text-sm font-medium text-green-600">
                    = {formatPriceDisplay(formData.subscriptionPrice)}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-start">
                <Calendar className="h-5 w-5 text-green-600 mr-2 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-green-700">Subscription Preview</p>
                  <p className="text-sm text-green-600 mt-1">
                    Monthly billing: <span className="font-semibold">{formatPriceDisplay(formData.subscriptionPrice)}</span>
                    {formData.subscriptionEndDate && (
                      <span> • Expires: {new Date(formData.subscriptionEndDate).toLocaleDateString()}</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating User...
                </span>
              ) : (
                <span className="flex items-center">
                  <Save className="h-4 w-4 mr-2" />
                  Create User
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddUserModal; 