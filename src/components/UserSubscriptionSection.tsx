import React, { useState, useEffect } from 'react';
import { CreditCard, Calendar, DollarSign, Clock, Check, AlertTriangle, X, Ban, AlertCircle, ChevronUp, ChevronDown } from 'lucide-react';
import { getCurrentUserPayments, PaymentDetails, cancelSubscription, checkSubscriptionStatus } from '../services/authService';

const UserSubscriptionSection: React.FC = () => {
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    fetchPaymentDetails();
    fetchSubscriptionStatus();
  }, []);

  const fetchSubscriptionStatus = async () => {
    try {
      const status = await checkSubscriptionStatus();
      setSubscriptionStatus(status);
    } catch (err) {
      console.error('Failed to fetch subscription status:', err);
    }
  };

  const fetchPaymentDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const details = await getCurrentUserPayments();
      setPaymentDetails(details);
    } catch (err: any) {
      console.error('Failed to fetch payment details:', err);
      setError(err.message || 'Failed to load subscription details');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    setCancelling(true);
    try {
      const result = await cancelSubscription();
      setShowCancelModal(false);
      
      // Refresh the data
      await fetchPaymentDetails();
      await fetchSubscriptionStatus();
      
      // Show success message (you could add a toast here)
      setError(''); // Clear any previous errors
    } catch (err: any) {
      setError(err.message || 'Failed to cancel subscription');
    } finally {
      setCancelling(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-100';
      case 'cancelled':
        return 'text-orange-600 bg-orange-100';
      case 'past_due':
        return 'text-red-600 bg-red-100';
      case 'canceled':
        return 'text-gray-600 bg-gray-100';
      case 'incomplete':
        return 'text-yellow-600 bg-yellow-100';
      case 'trialing':
        return 'text-blue-600 bg-blue-100';
      case 'admin':
        return 'text-purple-600 bg-purple-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <Check className="h-4 w-4" />;
      case 'cancelled':
        return <Ban className="h-4 w-4" />;
      case 'past_due':
        return <AlertTriangle className="h-4 w-4" />;
      case 'canceled':
        return <X className="h-4 w-4" />;
      case 'incomplete':
        return <Clock className="h-4 w-4" />;
      case 'trialing':
        return <Clock className="h-4 w-4" />;
      case 'admin':
        return <Check className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const canCancelSubscription = () => {
    return subscriptionStatus && 
           subscriptionStatus.subscriptionStatus === 'active' && 
           !subscriptionStatus.cancelAtPeriodEnd &&
           subscriptionStatus.daysRemaining > 0;
  };

  const isSubscriptionCancelled = () => {
    return subscriptionStatus && 
           (subscriptionStatus.subscriptionStatus === 'cancelled' || 
            subscriptionStatus.cancelAtPeriodEnd);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
        <div className="p-6">
          <div 
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-r from-green-400 to-green-500 w-10 h-10 rounded-lg flex items-center justify-center animate-pulse">
                <CreditCard className="h-5 w-5 text-white" />
              </div>
              <h2 className="ml-3 text-2xl font-bold text-gray-900">Subscription</h2>
            </div>
            <button className="p-1 rounded-full hover:bg-gray-100">
              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          </div>
          
          {isExpanded && (
          <div className="mt-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
          )}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
        <div className="p-6">
          <div 
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-r from-green-400 to-green-500 w-10 h-10 rounded-lg flex items-center justify-center">
                <CreditCard className="h-5 w-5 text-white" />
              </div>
              <h2 className="ml-3 text-2xl font-bold text-gray-900">Subscription</h2>
            </div>
            <button className="p-1 rounded-full hover:bg-gray-100">
              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          </div>
          
          {isExpanded && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
          )}
        </div>
      </div>
    );
  }

  if (!paymentDetails) {
    return null;
  }

  // Handle admin users
  if (paymentDetails.subscriptionStatus === 'admin') {
    return (
      <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
        <div className="p-6">
          <div 
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-r from-green-400 to-green-500 w-10 h-10 rounded-lg flex items-center justify-center">
                <CreditCard className="h-5 w-5 text-white" />
              </div>
              <h2 className="ml-3 text-2xl font-bold text-gray-900">Subscription</h2>
            </div>
            <button className="p-1 rounded-full hover:bg-gray-100">
              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          </div>
          
          {isExpanded && (
          <div className="mt-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="flex items-center">
              <div className="bg-purple-100 p-2 rounded-full mr-3">
                <Check className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-purple-800">Admin Account</h3>
                <p className="text-purple-600">You have administrative access to the system.</p>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
      <div className="p-6">
        <div 
          className="flex items-center justify-between cursor-pointer"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center">
            <div className="bg-gradient-to-r from-green-400 to-green-500 w-10 h-10 rounded-lg flex items-center justify-center shadow-lg">
              <CreditCard className="h-5 w-5 text-white" />
            </div>
            <h2 className="ml-3 text-2xl font-bold text-gray-900">Subscription</h2>
          </div>
          <button className="p-1 rounded-full hover:bg-gray-100">
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>

        {isExpanded && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6 mt-6">
              {/* Subscription Status */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-600">Status</h3>
                  <div className={`px-2 py-1 rounded-full text-xs font-medium flex items-center ${getStatusColor(paymentDetails.subscriptionStatus)}`}>
                    {getStatusIcon(paymentDetails.subscriptionStatus)}
                    <span className="ml-1 capitalize">{paymentDetails.subscriptionStatus}</span>
                  </div>
                </div>
              </div>

              {/* Renewal Price */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-600">Renewal Price</h3>
                  <DollarSign className="h-5 w-5 text-green-600" />
                </div>
                <p className="text-2xl font-bold text-green-700">${paymentDetails.amount}</p>
              </div>

              {/* Days Remaining */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-600">Days Remaining</h3>
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <p className="text-2xl font-bold text-blue-700">{paymentDetails.daysRemaining}</p>
              </div>

              {/* Next Payment */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-600">Subscription Expires</h3>
                  <Calendar className="h-5 w-5 text-purple-600" />
                </div>
                <p className="text-sm font-bold text-purple-700">
                  {paymentDetails.subscriptionEndDate && paymentDetails.subscriptionEndDate !== 'not_set' ? 
                    formatDate(paymentDetails.subscriptionEndDate) : 'Not set'}
                </p>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-xl border border-green-200 mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
                <CreditCard className="h-5 w-5 text-green-600 mr-2" />
                Payment Method
              </h3>
              <div className="flex items-center">
                <div className="bg-green-100 p-2 rounded-lg mr-3">
                  <CreditCard className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-800">{paymentDetails.paymentMethod}</p>
                  <p className="text-sm text-gray-600">Primary payment method</p>
                </div>
              </div>
            </div>

            {/* Payment History */}
            {paymentDetails.paymentHistory && paymentDetails.paymentHistory.length > 0 && (
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200 mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Payments</h3>
                <div className="space-y-3">
                  {paymentDetails.paymentHistory.slice(0, 3).map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                      <div className="flex items-center">
                        <div className={`p-2 rounded-full mr-3 ${
                          payment.status === 'paid' ? 'bg-green-100' : 'bg-gray-100'
                        }`}>
                          <DollarSign className={`h-4 w-4 ${
                            payment.status === 'paid' ? 'text-green-600' : 'text-gray-600'
                          }`} />
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{payment.description}</p>
                          <p className="text-sm text-gray-600">{formatDate(payment.created)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-800">${payment.amount}</p>
                        <p className={`text-xs font-medium capitalize ${
                          payment.status === 'paid' ? 'text-green-600' : 'text-gray-600'
                        }`}>
                          {payment.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cancellation Notice */}
            {isSubscriptionCancelled() && (
              <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200 mb-6">
                <div className="flex items-start">
                  <div className="bg-orange-100 p-2 rounded-full mr-3">
                    <Ban className="h-5 w-5 text-orange-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-orange-800 mb-2">Subscription Cancelled</h3>
                    <p className="text-orange-700 text-sm mb-2">
                      Your subscription has been cancelled and will not auto-renew. You will continue to have access to all features until your current billing period ends.
                    </p>
                    {subscriptionStatus?.cancelledAt && (
                      <p className="text-orange-600 text-xs">
                        Cancelled on: {formatDate(subscriptionStatus.cancelledAt)}
                      </p>
                    )}
                    <p className="text-orange-600 text-xs mt-1">
                      Access expires: {subscriptionStatus?.subscriptionEndDate && formatDate(subscriptionStatus.subscriptionEndDate)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Subscription Actions */}
            {canCancelSubscription() && (
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Subscription Management</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-700 font-medium">Cancel Subscription</p>
                    <p className="text-sm text-gray-600">Stop future billing while keeping access until the end of your current period</p>
                  </div>
                  <button
                    onClick={() => setShowCancelModal(true)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center font-medium"
                  >
                    <Ban className="h-4 w-4 mr-2" />
                    Cancel Subscription
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Cancel Subscription Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all">
            {/* Header */}
            <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between text-white">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/20 rounded-full">
                    <Ban className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Cancel Subscription</h2>
                    <p className="text-red-100 text-sm">This action cannot be undone</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="p-1 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="mb-6">
                <div className="flex items-start space-x-3 mb-4">
                  <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">What happens when you cancel?</h3>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li className="flex items-start">
                        <div className="w-2 h-2 bg-gray-400 rounded-full mr-3 mt-2"></div>
                        Your subscription will not auto-renew
                      </li>
                      <li className="flex items-start">
                        <div className="w-2 h-2 bg-gray-400 rounded-full mr-3 mt-2"></div>
                        You'll keep access until {subscriptionStatus?.subscriptionEndDate && formatDate(subscriptionStatus.subscriptionEndDate)}
                      </li>
                      <li className="flex items-start">
                        <div className="w-2 h-2 bg-gray-400 rounded-full mr-3 mt-2"></div>
                        No further charges will be made
                      </li>
                      <li className="flex items-start">
                        <div className="w-2 h-2 bg-gray-400 rounded-full mr-3 mt-2"></div>
                        You can resubscribe anytime before expiration
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  disabled={cancelling}
                >
                  Keep Subscription
                </button>
                <button
                  onClick={handleCancelSubscription}
                  disabled={cancelling}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 flex items-center justify-center"
                >
                  {cancelling ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Cancelling...
                    </span>
                  ) : (
                    'Cancel Subscription'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserSubscriptionSection; 