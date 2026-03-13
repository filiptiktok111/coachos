import React, { useState, useEffect } from 'react';
import { CreditCard, AlertTriangle, Clock, Zap } from 'lucide-react';
import StripePaymentModal from './StripePaymentModal';
import { checkSubscriptionStatus, getCurrentUserPayments, getSubscriptionPrice } from '../services/authService';

interface SubscriptionGuardProps {
  children: React.ReactNode;
  userEmail: string;
}

interface SubscriptionStatus {
  isActive: boolean;
  subscriptionStatus: string;
  daysRemaining: number;
  subscriptionEndDate?: string;
  cancelledAt?: string;
}

interface CachedSubscriptionData {
  status: SubscriptionStatus;
  timestamp: number;
  userEmail: string;
}

const SubscriptionGuard: React.FC<SubscriptionGuardProps> = ({ children, userEmail }) => {
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);
  const [renewalPrice, setRenewalPrice] = useState<number>(115.00); // Default fallback
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [error, setError] = useState<string>('');

  // Cache key for localStorage
  const CACHE_KEY = 'subscription_status_cache';
  const CACHE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

  useEffect(() => {
    checkUserSubscriptionStatus();
    fetchUserRenewalPrice();
  }, [userEmail]);

  const fetchUserRenewalPrice = async () => {
    try {
      const paymentDetails = await getCurrentUserPayments();
      setRenewalPrice(paymentDetails.amount);
    } catch (error) {
      console.error('Failed to fetch renewal price:', error);
      // Fall back to global subscription price from SiteSettings
      try {
        const { subscriptionPrice } = await getSubscriptionPrice();
        setRenewalPrice(subscriptionPrice);
      } catch (e) {
        // Keep default price if even that fails
      }
    }
  };

  const getCachedSubscriptionStatus = (): SubscriptionStatus | null => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) {
        console.log('📊 No cached subscription status found');
        return null;
      }

      const cachedData: CachedSubscriptionData = JSON.parse(cached);
      const now = Date.now();
      const cacheAge = now - cachedData.timestamp;

      // Check if cache is still valid (less than 24 hours old) and for the same user
      if (cacheAge < CACHE_DURATION_MS && cachedData.userEmail === userEmail) {
        const hoursLeft = Math.round((CACHE_DURATION_MS - cacheAge) / (1000 * 60 * 60));
        console.log(`📊 Using cached subscription status (${hoursLeft}h remaining until next check)`);
        return cachedData.status;
      } else if (cachedData.userEmail !== userEmail) {
        console.log('📊 Cached subscription is for different user, will refresh');
        localStorage.removeItem(CACHE_KEY);
        return null;
      } else {
        console.log('📊 Cached subscription status expired, will refresh');
        localStorage.removeItem(CACHE_KEY);
        return null;
      }
    } catch (error) {
      console.error('Failed to parse cached subscription status:', error);
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
  };

  const setCachedSubscriptionStatus = (status: SubscriptionStatus) => {
    try {
      const cacheData: CachedSubscriptionData = {
        status,
        timestamp: Date.now(),
        userEmail
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
      console.log('📊 Subscription status cached for 24 hours');
    } catch (error) {
      console.error('Failed to cache subscription status:', error);
    }
  };

  const checkUserSubscriptionStatus = async (forceRefresh: boolean = false) => {
    try {
      setLoading(true);
      setError('');

      // Try to use cached data first (unless force refresh)
      if (!forceRefresh) {
        const cachedStatus = getCachedSubscriptionStatus();
        if (cachedStatus) {
          setSubscriptionStatus(cachedStatus);
          setLoading(false);
          return;
        }
      }

      // No valid cache found or force refresh requested - fetch from API
      console.log('📊 Fetching fresh subscription status from API...');
      const status = await checkSubscriptionStatus();
      setSubscriptionStatus(status);

      // Cache the fresh data
      setCachedSubscriptionStatus(status);

    } catch (err: any) {
      console.error('Failed to check subscription status:', err);
      setError('Failed to verify subscription status');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = async (paymentMethodId: string) => {
    setShowPaymentModal(false);

    try {
      // Use new renewal endpoint for one-time payments
      const { renewSubscription } = await import('../services/authService');
      const result = await renewSubscription(paymentMethodId);

      console.log('✅ Successfully renewed subscription:', result);

      // Force refresh subscription status and renewal price after renewal
      await checkUserSubscriptionStatus(true);
      await fetchUserRenewalPrice();

    } catch (error: any) {
      console.error('❌ Failed to renew subscription:', error);
      setError(`Payment processed but subscription renewal failed: ${error.message}`);

      // Still refresh status and price in case payment went through
      await checkUserSubscriptionStatus(true);
      await fetchUserRenewalPrice();
    }
  };

  const handlePaymentError = (error: string) => {
    setError(error);
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking subscription status...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-8 text-center">
          <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => checkUserSubscriptionStatus()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Admin users bypass subscription check
  if (subscriptionStatus?.subscriptionStatus === 'admin') {
    return <>{children}</>;
  }

  // Check if subscription is expired or needs payment
  const isSubscriptionExpired = subscriptionStatus && !subscriptionStatus.isActive;

  // Show expired subscription screen
  if (isSubscriptionExpired) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">
              {subscriptionStatus.subscriptionStatus === 'cancelled'
                ? 'Subscription Cancelled'
                : 'Subscription Expired'
              }
            </h1>
            {subscriptionStatus.subscriptionStatus === 'cancelled' ? (
              <p className="text-red-100">
                Your subscription has been cancelled and access has expired.
              </p>
            ) : (
              <p className="text-red-100">
                Your subscription has expired and needs to be renewed.
              </p>
            )}
          </div>

          {/* Content */}
          <div className="p-8">
            <div className="text-center mb-8">
              <p className="text-gray-600 mb-6">
                To continue accessing your personalized workout plans, meal plans, and coaching support,
                please renew your subscription.
              </p>

              {subscriptionStatus && (
                <div className={`border rounded-lg p-4 mb-6 ${subscriptionStatus.subscriptionStatus === 'cancelled'
                    ? 'bg-orange-50 border-orange-200'
                    : 'bg-red-50 border-red-200'
                  }`}>
                  <div className="flex items-center justify-center mb-2">
                    <Clock className={`h-5 w-5 mr-2 ${subscriptionStatus.subscriptionStatus === 'cancelled'
                        ? 'text-orange-500'
                        : 'text-red-500'
                      }`} />
                    <span className={`font-medium ${subscriptionStatus.subscriptionStatus === 'cancelled'
                        ? 'text-orange-800'
                        : 'text-red-800'
                      }`}>
                      {subscriptionStatus.daysRemaining < 0
                        ? `Expired ${Math.abs(subscriptionStatus.daysRemaining)} days ago`
                        : `${subscriptionStatus.daysRemaining} days remaining`
                      }
                    </span>
                  </div>
                  {subscriptionStatus.subscriptionEndDate && (
                    <p className={`text-sm ${subscriptionStatus.subscriptionStatus === 'cancelled'
                        ? 'text-orange-600'
                        : 'text-red-600'
                      }`}>
                      {subscriptionStatus.subscriptionStatus === 'cancelled'
                        ? 'Access ended: '
                        : 'Subscription end date: '
                      }{new Date(subscriptionStatus.subscriptionEndDate).toLocaleDateString()}
                    </p>
                  )}
                  {subscriptionStatus.cancelledAt && (
                    <p className="text-sm text-orange-600 mt-1">
                      Cancelled on: {new Date(subscriptionStatus.cancelledAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Features reminder */}
            <div className="bg-blue-50 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-blue-900 mb-4 flex items-center">
                <Zap className="h-5 w-5 mr-2" />
                What you'll get back:
              </h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  Personalized workout plans
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  Custom meal plans & nutrition guidance
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  Direct coach messaging & support
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  Progress tracking & analytics
                </li>
              </ul>
            </div>

            {/* Action buttons */}
            <div className="space-y-3">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all transform hover:scale-105 flex items-center justify-center"
              >
                <CreditCard className="h-5 w-5 mr-2" />
                Renew Subscription - ${renewalPrice.toFixed(2)}/month
              </button>

              <div className="text-center">
                <p className="text-xs text-gray-500">
                  Secure payment powered by Stripe
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Stripe Payment Modal */}
        <StripePaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onPaymentSuccess={handlePaymentSuccess}
          onPaymentError={handlePaymentError}
          amount={renewalPrice * 100} // $115.00
          customerEmail={userEmail}
        />
      </div>
    );
  }

  // If subscription is active, render children
  return <>{children}</>;
};

export default SubscriptionGuard; 