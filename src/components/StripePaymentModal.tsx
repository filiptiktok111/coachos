import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { X, CreditCard, Lock, Shield, Star, CheckCircle } from 'lucide-react';
import api from '../services/api';

interface StripePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: (paymentMethodId: string) => void;
  onPaymentError: (error: string) => void;
  amount: number; // Amount in cents (monthly)
  customerEmail: string;
  // Promo fields (optional — only used on registration)
  promoEnabled?: boolean;
  promoMonths?: number;
  promoPrice?: number; // In dollars
  selectedPlan?: 'monthly' | 'promo';
  onPlanChange?: (plan: 'monthly' | 'promo') => void;
}

// Initialize Stripe with publishable key (env var for staging, fallback to live)
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_live_51GfTp4EzqsuwbsDMC4IKNJ9WczZCiHFW189L3ex5ehHYtbfjPM3d0YHxF56pTuN01UCF8cxU5nBlVa9HIJpHVvEW007ZfMLrub');

const PaymentForm: React.FC<{
  onPaymentSuccess: (paymentMethodId: string) => void;
  onPaymentError: (error: string) => void;
  amount: number;
  customerEmail: string;
  onClose: () => void;
}> = ({ onPaymentSuccess, onPaymentError, amount, customerEmail, onClose }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardholderName, setCardholderName] = useState('');
  const [nameError, setNameError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      onPaymentError('Stripe has not loaded yet');
      return;
    }

    if (!cardholderName.trim()) {
      setNameError('Please enter the cardholder name');
      return;
    }
    setNameError('');

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      onPaymentError('Card element not found');
      return;
    }

    setIsProcessing(true);

    try {
      // Create payment method using Stripe Elements
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
        billing_details: {
          name: cardholderName,
          email: customerEmail,
        },
      });

      if (error) {
        onPaymentError(error.message || 'Failed to create payment method');
        return;
      }

      if (!paymentMethod) {
        onPaymentError('Failed to create payment method');
        return;
      }

      // For registration flow, just create payment method and let backend handle payment intent
      // The registration endpoint will handle the payment processing
      onPaymentSuccess(paymentMethod.id);
    } catch (error) {
      let errorMessage = 'Payment failed';

      if ((error as any).response?.data?.error) {
        errorMessage = (error as any).response.data.error;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      onPaymentError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#424770',
        '::placeholder': {
          color: '#aab7c4',
        },
        fontFamily: 'system-ui, -apple-system, sans-serif',
      },
      invalid: {
        color: '#9e2146',
      },
    },
    hidePostalCode: true,
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Cardholder Name
        </label>
        <input
          type="text"
          value={cardholderName}
          onChange={(e) => setCardholderName(e.target.value)}
          className={`w-full px-4 py-2 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${nameError ? 'border-red-500 bg-red-50' : 'border-gray-200 focus:border-blue-500'
            }`}
          placeholder="John Doe"
        />
        {nameError && (
          <p className="text-red-500 text-xs mt-1 flex items-center">
            <X className="h-3 w-3 mr-1" />
            {nameError}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Card Information
        </label>
        <div className="border-2 border-gray-200 rounded-xl p-4 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500 transition-all">
          <CardElement options={cardElementOptions} />
        </div>
      </div>

      {/* Security Notice */}
      <div className="flex items-center justify-center space-x-2 text-sm text-gray-600 bg-gray-50 p-2 rounded-lg">
        <Lock className="h-4 w-4" />
        <span>Your payment information is encrypted and secure</span>
      </div>

      <div className="flex space-x-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 px-6 py-2 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-medium"
          disabled={isProcessing}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isProcessing || !stripe}
          className="flex-1 px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:hover:scale-100"
        >
          {isProcessing ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Processing...
            </span>
          ) : (
            <span className="flex items-center justify-center">
              <Shield className="h-5 w-5 mr-2" />
              Pay ${(amount / 100).toFixed(2)}
            </span>
          )}
        </button>
      </div>
    </form>
  );
};

const StripePaymentModal: React.FC<StripePaymentModalProps> = ({
  isOpen,
  onClose,
  onPaymentSuccess,
  onPaymentError,
  amount,
  customerEmail,
  promoEnabled,
  promoMonths,
  promoPrice,
  selectedPlan = 'monthly',
  onPlanChange,
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Calculate display amount based on selected plan
  const displayAmount = selectedPlan === 'promo' && promoPrice
    ? Math.round(promoPrice * 100)
    : amount;
  const monthlyPrice = amount / 100;
  const savingsPercent = promoEnabled && promoMonths && promoPrice && monthlyPrice > 0
    ? Math.round((1 - promoPrice / (monthlyPrice * promoMonths)) * 100)
    : 0;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto transform animate-in slide-in-from-bottom-4 duration-300">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 p-4 sm:p-6 rounded-t-2xl">
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="p-1.5 sm:p-2 bg-white/20 rounded-full">
                <Shield className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold">Secure Payment</h2>
                <p className="text-blue-100 text-xs sm:text-sm">256-bit SSL encryption</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/20 rounded-full transition-colors"
            >
              <X className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>

          {/* Price Display */}
          <div className="mt-3 sm:mt-4 text-center">
            <div className="inline-flex items-center space-x-2 bg-white/20 rounded-full px-4 sm:px-6 py-1.5 sm:py-2">
              <Star className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-300" />
              <span className="text-xl sm:text-2xl font-bold text-white">${(displayAmount / 100).toFixed(2)}</span>
              <span className="text-white text-sm sm:text-base">
                {selectedPlan === 'promo' && promoMonths ? `/ ${promoMonths} mo` : '/month'}
              </span>
            </div>
            <p className="text-white text-xs sm:text-sm mt-1 sm:mt-2">
              {selectedPlan === 'promo' ? 'Premium Coach OS Promo Package' : 'Premium Coach OS Subscription'}
            </p>
          </div>
        </div>

        <div className="p-3 sm:p-6">
          {/* Plan Picker — only show when promo is available */}
          {promoEnabled && promoMonths && promoPrice && onPlanChange && (
            <div className="mb-3 sm:mb-4 space-y-1.5 sm:space-y-2">
              <h3 className="text-xs sm:text-sm font-semibold text-gray-700 mb-1 sm:mb-2">Choose your plan</h3>

              {/* Monthly Option */}
              <button
                type="button"
                onClick={() => onPlanChange('monthly')}
                className={`w-full flex items-center justify-between p-2 sm:p-3 rounded-xl border-2 transition-all ${selectedPlan === 'monthly'
                  ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                  : 'border-gray-200 hover:border-gray-300'
                  }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedPlan === 'monthly' ? 'border-blue-500' : 'border-gray-300'
                    }`}>
                    {selectedPlan === 'monthly' && (
                      <div className="w-3 h-3 rounded-full bg-blue-500" />
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-sm sm:text-base font-semibold text-gray-900">Monthly</p>
                    <p className="text-xs text-gray-500 hidden sm:block">1 month subscription</p>
                  </div>
                </div>
                <span className="text-sm sm:text-base font-bold text-gray-900">${monthlyPrice.toFixed(2)}/mo</span>
              </button>

              {/* Promo Option */}
              <button
                type="button"
                onClick={() => onPlanChange('promo')}
                className={`w-full flex items-center justify-between p-2 sm:p-3 rounded-xl border-2 transition-all relative ${selectedPlan === 'promo'
                  ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                  : 'border-gray-200 hover:border-gray-300'
                  }`}
              >
                {savingsPercent > 0 && (
                  <span className="absolute -top-2 right-3 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    Save {savingsPercent}%
                  </span>
                )}
                <div className="flex items-center space-x-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedPlan === 'promo' ? 'border-green-500' : 'border-gray-300'
                    }`}>
                    {selectedPlan === 'promo' && (
                      <div className="w-3 h-3 rounded-full bg-green-500" />
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-sm sm:text-base font-semibold text-gray-900">{promoMonths} Months</p>
                    <p className="text-xs text-gray-500 hidden sm:block">${(promoPrice / promoMonths).toFixed(2)}/mo effective</p>
                  </div>
                </div>
                <span className="text-sm sm:text-base font-bold text-gray-900">${promoPrice.toFixed(2)}</span>
              </button>
            </div>
          )}

          {/* Features List */}
          <div className="mb-3 sm:mb-4 p-2 sm:p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-200">
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center">
              <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
              What you get:
            </h3>
            <ul className="space-y-1 text-sm text-gray-700">
              <li className="flex items-center">
                <CheckCircle className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                Personalized workout plans
              </li>
              <li className="flex items-center">
                <CheckCircle className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                Custom meal plans & nutrition guidance
              </li>
              <li className="flex items-center">
                <CheckCircle className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                Direct coach messaging & support
              </li>
              <li className="flex items-center">
                <CheckCircle className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                Progress tracking & analytics
              </li>
            </ul>
          </div>

          <Elements stripe={stripePromise}>
            <PaymentForm
              onPaymentSuccess={onPaymentSuccess}
              onPaymentError={onPaymentError}
              amount={displayAmount}
              customerEmail={customerEmail}
              onClose={onClose}
            />
          </Elements>

          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500 leading-relaxed">
              By completing this purchase, you agree to our{' '}
              <span className="text-blue-600 hover:underline cursor-pointer">Terms of Service</span>{' '}
              and{' '}
              <span className="text-blue-600 hover:underline cursor-pointer">Privacy Policy</span>
              <br />
              Subscription can be cancelled anytime
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StripePaymentModal; 