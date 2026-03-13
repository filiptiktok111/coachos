import React, { useState, useEffect } from 'react';
import { X, CreditCard, Calendar, Clock, DollarSign, CheckCircle, AlertCircle, Save, Edit, Shield, Zap, AlertTriangle } from 'lucide-react';
import { AuthUser } from '../types';
import api from '../services/api';
import { getSubscriptionPrice } from '../services/authService';

interface PaymentDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser;
  isAdmin?: boolean;
}

interface PaymentDetails {
  userId: string;
  stripeCustomerId: string;
  lastPaymentDate: string;
  nextPaymentDate: string;
  subscriptionStatus: 'active' | 'past_due' | 'canceled' | 'incomplete' | 'trialing' | 'expired' | 'admin';
  amount: number;
  paymentMethod: string;
  daysRemaining: number;
  subscriptionId?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  subscriptionEndDate?: string;
  subscriptionType?: 'stripe' | 'manual';
  paymentHistory: Array<{
    id: string;
    amount: number;
    status: string;
    created: string;
    description: string;
  }>;
}

interface StripeStatus {
  configured: boolean;
  mode: 'live' | 'test' | 'manual';
}

const PaymentDetailsModal: React.FC<PaymentDetailsModalProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin = false
}) => {
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [stripeStatus, setStripeStatus] = useState<StripeStatus>({ configured: false, mode: 'manual' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [editingSubscription, setEditingSubscription] = useState(false);
  const [newSubscriptionEndDate, setNewSubscriptionEndDate] = useState('');
  const [newSubscriptionStatus, setNewSubscriptionStatus] = useState<'active' | 'expired' | 'trial'>('active');
  const [newSubscriptionPrice, setNewSubscriptionPrice] = useState('115.00');
  const [newSubscriptionCurrency, setNewSubscriptionCurrency] = useState('usd');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      fetchPaymentDetails();
      if (isAdmin) {
        fetchStripeStatus();
      }
      // Fetch global default price for placeholder/default
      getSubscriptionPrice().then(({ subscriptionPrice }) => {
        setNewSubscriptionPrice(subscriptionPrice.toFixed(2));
      });
    }
  }, [isOpen, user, isAdmin]);

  const fetchStripeStatus = async () => {
    try {
      const response = await api.get('/api/admin/stripe-status');
      setStripeStatus(response.data);
    } catch (error) {
      console.error('Failed to fetch Stripe status:', error);
      setStripeStatus({ configured: false, mode: 'manual' });
    }
  };

  const fetchPaymentDetails = async () => {
    try {
      setLoading(true);
      setError('');

      // Try to get subscription info from user data first
      const userResponse = await api.get(`/api/users/${user.id}`);
      const userData = userResponse.data;

      // Try to get Stripe payment details if available
      let stripeDetails = null;
      try {
        const stripeResponse = await api.get(`/api/payments/${user.id}`);
        stripeDetails = stripeResponse.data;
      } catch (stripeError) {
        console.log('No Stripe details available:', stripeError);
      }

      // Combine user subscription data with Stripe data
      const subscriptionEndDate = userData.subscriptionEndDate;
      const subscriptionStatus = userData.subscriptionStatus || 'trial';
      const subscriptionType = userData.subscriptionType || 'manual';
      const subscriptionPrice = userData.subscriptionPrice || 99.00;
      const subscriptionCurrency = userData.subscriptionCurrency || 'usd';

      let daysRemaining = 0;
      if (subscriptionEndDate) {
        const endDate = new Date(subscriptionEndDate);
        const today = new Date();
        const timeDiff = endDate.getTime() - today.getTime();
        daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));
      }

      const combinedDetails: PaymentDetails = {
        userId: user.id,
        stripeCustomerId: stripeDetails?.stripeCustomerId || userData.stripeCustomerId || '',
        lastPaymentDate: stripeDetails?.lastPaymentDate || new Date().toISOString().split('T')[0],
        nextPaymentDate: subscriptionEndDate || stripeDetails?.nextPaymentDate || new Date().toISOString().split('T')[0],
        subscriptionStatus: subscriptionStatus as any,
        amount: subscriptionPrice,
        paymentMethod: stripeDetails?.paymentMethod || 'Manual subscription',
        daysRemaining,
        subscriptionId: stripeDetails?.subscriptionId || userData.stripeSubscriptionId,
        currentPeriodStart: stripeDetails?.currentPeriodStart || new Date().toISOString().split('T')[0],
        currentPeriodEnd: subscriptionEndDate || stripeDetails?.currentPeriodEnd || new Date().toISOString().split('T')[0],
        subscriptionEndDate,
        subscriptionType,
        paymentHistory: stripeDetails?.paymentHistory || [],
      };

      setPaymentDetails(combinedDetails);
      setNewSubscriptionEndDate(subscriptionEndDate || '');
      setNewSubscriptionStatus(subscriptionStatus);
      setNewSubscriptionPrice(subscriptionPrice.toString());
      setNewSubscriptionCurrency(subscriptionCurrency);
    } catch (error: any) {
      console.error('Error fetching payment details:', error);
      setError('Failed to load subscription information');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscriptionUpdate = async () => {
    if (!newSubscriptionEndDate) {
      setError('Please select a subscription end date');
      return;
    }

    const price = parseFloat(newSubscriptionPrice);
    if (isNaN(price) || price < 1.00) {
      setError('Price must be at least $1.00');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await api.patch(`/api/admin/users/${user.id}/subscription`, {
        subscriptionEndDate: newSubscriptionEndDate,
        subscriptionStatus: newSubscriptionStatus,
        subscriptionPrice: price,
        subscriptionCurrency: newSubscriptionCurrency
      });

      if (response.data.message) {
        // Refresh the data
        await fetchPaymentDetails();
        setEditingSubscription(false);
      }
    } catch (error: any) {
      console.error('Failed to update subscription:', error);
      setError(error.response?.data?.error || 'Failed to update subscription');
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-100';
      case 'expired':
        return 'text-red-600 bg-red-100';
      case 'past_due':
        return 'text-red-600 bg-red-100';
      case 'canceled':
        return 'text-gray-600 bg-gray-100';
      case 'incomplete':
        return 'text-yellow-600 bg-yellow-100';
      case 'trialing':
      case 'trial':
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
        return <CheckCircle className="h-4 w-4" />;
      case 'expired':
      case 'past_due':
        return <AlertCircle className="h-4 w-4" />;
      case 'canceled':
        return <X className="h-4 w-4" />;
      case 'incomplete':
        return <AlertCircle className="h-4 w-4" />;
      case 'trialing':
      case 'trial':
        return <Clock className="h-4 w-4" />;
      case 'admin':
        return <Shield className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatPriceDisplay = (amount: string | number) => {
    const price = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(price)) return '$0.00';
    return `$${price.toFixed(2)}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto transform transition-all">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-t-2xl sticky top-0">
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white/20 rounded-full">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Subscription Details</h2>
                <p className="text-green-100 text-sm">{user.name}</p>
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

        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
              <span className="ml-3 text-gray-600">Loading subscription details...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-6">
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
                <p className="text-red-700">{error}</p>
              </div>
              <button
                onClick={fetchPaymentDetails}
                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Retry
              </button>
            </div>
          ) : paymentDetails ? (
            <>
              {/* Subscription Status */}
              <div className="mb-6 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">Subscription Status</h3>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(paymentDetails.subscriptionStatus)}`}>
                      {getStatusIcon(paymentDetails.subscriptionStatus)}
                      <span className="ml-1">{paymentDetails.subscriptionStatus.charAt(0).toUpperCase() + paymentDetails.subscriptionStatus.slice(1)}</span>
                    </span>
                    {paymentDetails.subscriptionType && (
                      <span className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded-full">
                        {paymentDetails.subscriptionType}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center space-x-3 p-3 bg-white rounded-lg">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <DollarSign className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Renewal Price</p>
                      <p className="text-lg font-semibold text-gray-900">{formatPriceDisplay(paymentDetails.amount)}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 p-3 bg-white rounded-lg">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Clock className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Days Remaining</p>
                      <p className={`text-lg font-semibold ${paymentDetails.daysRemaining > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {paymentDetails.daysRemaining > 0 ? paymentDetails.daysRemaining : 'Expired'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 p-3 bg-white rounded-lg">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Calendar className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">End Date</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {paymentDetails.subscriptionEndDate ? formatDate(paymentDetails.subscriptionEndDate) : 'Not set'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Subscription Management */}
              {isAdmin && (
                <div className="mb-6 border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                    <Shield className="h-5 w-5 text-blue-600 mr-2" />
                    Admin Controls
                  </h3>

                  {/* Stripe Integration Status */}
                  <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${stripeStatus.configured ? 'bg-green-100' : 'bg-yellow-100'}`}>
                          {stripeStatus.configured ? (
                            <Zap className="h-5 w-5 text-green-600" />
                          ) : (
                            <AlertTriangle className="h-5 w-5 text-yellow-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Stripe Integration</p>
                          <p className="text-sm text-gray-600">
                            {stripeStatus.configured ?
                              `Connected - ${stripeStatus.mode} mode` :
                              'Not configured - Manual mode only'
                            }
                          </p>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${stripeStatus.configured
                          ? stripeStatus.mode === 'live'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-blue-100 text-blue-700'
                          : 'bg-yellow-100 text-yellow-700'
                        }`}>
                        {stripeStatus.configured ? stripeStatus.mode.toUpperCase() : 'MANUAL'}
                      </span>
                    </div>
                    {!stripeStatus.configured && (
                      <div className="mt-3 text-xs text-gray-600">
                        💡 When Stripe keys are configured, subscription changes will automatically sync with Stripe
                      </div>
                    )}
                  </div>

                  {!editingSubscription ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">Manage Subscription</p>
                          <p className="text-sm text-gray-600">
                            Update subscription end date and status
                            {stripeStatus.configured && <span className="text-blue-600"> (will sync with Stripe)</span>}
                          </p>
                        </div>
                        <button
                          onClick={() => setEditingSubscription(true)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Subscription
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-blue-50 rounded-lg">
                      {stripeStatus.configured && (
                        <div className="mb-3 p-3 bg-blue-100 border border-blue-200 rounded-lg">
                          <div className="flex items-center">
                            <Zap className="h-4 w-4 text-blue-600 mr-2" />
                            <span className="text-sm text-blue-700 font-medium">
                              Changes will automatically sync with Stripe
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Subscription End Date
                          </label>
                          <input
                            type="date"
                            value={newSubscriptionEndDate}
                            onChange={(e) => setNewSubscriptionEndDate(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Subscription Status
                          </label>
                          <select
                            value={newSubscriptionStatus}
                            onChange={(e) => setNewSubscriptionStatus(e.target.value as any)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="active">Active</option>
                            <option value="expired">Expired</option>
                            <option value="trial">Trial</option>
                          </select>
                        </div>
                      </div>

                      {/* Pricing Section */}
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                          <DollarSign className="h-4 w-4 text-green-600 mr-2" />
                          Subscription Pricing
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Renewal Price (dollars)
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                value={newSubscriptionPrice}
                                onChange={(e) => setNewSubscriptionPrice(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="115.00"
                                min="1.00"
                                step="0.01"
                              />
                              <div className="absolute inset-y-0 right-3 flex items-center text-xs text-gray-500">
                                dollars
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Currency
                            </label>
                            <select
                              value={newSubscriptionCurrency}
                              onChange={(e) => setNewSubscriptionCurrency(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="usd">USD - US Dollar</option>
                              <option value="eur">EUR - Euro</option>
                              <option value="gbp">GBP - British Pound</option>
                              <option value="cad">CAD - Canadian Dollar</option>
                              <option value="aud">AUD - Australian Dollar</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex space-x-3">
                        <button
                          onClick={() => {
                            setEditingSubscription(false);
                            setError('');
                          }}
                          className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                          disabled={saving}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSubscriptionUpdate}
                          disabled={saving}
                          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                        >
                          {saving ? (
                            <span className="flex items-center">
                              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Updating...
                            </span>
                          ) : (
                            <span className="flex items-center">
                              <Save className="h-4 w-4 mr-2" />
                              {stripeStatus.configured ? 'Save & Sync' : 'Save Changes'}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Stripe Information */}
              {paymentDetails.stripeCustomerId && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Stripe Information</h3>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Customer ID:</p>
                        <p className="font-mono text-gray-800 break-all">{paymentDetails.stripeCustomerId}</p>
                      </div>
                      {paymentDetails.subscriptionId && (
                        <div>
                          <p className="text-gray-600">Subscription ID:</p>
                          <p className="font-mono text-gray-800 break-all">{paymentDetails.subscriptionId}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-gray-600">Payment Method:</p>
                        <p className="text-gray-800">{paymentDetails.paymentMethod}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment History */}
              {paymentDetails.paymentHistory && paymentDetails.paymentHistory.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Payment History</h3>
                  <div className="space-y-2">
                    {paymentDetails.paymentHistory.slice(0, 5).map((payment) => (
                      <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-full ${payment.status === 'paid' ? 'bg-green-100' : 'bg-gray-100'}`}>
                            <DollarSign className={`h-3 w-3 ${payment.status === 'paid' ? 'text-green-600' : 'text-gray-600'}`} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{payment.description}</p>
                            <p className="text-xs text-gray-600">{formatDate(payment.created)}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-gray-900">${payment.amount}</p>
                          <p className={`text-xs font-medium capitalize ${payment.status === 'paid' ? 'text-green-600' : 'text-gray-600'}`}>
                            {payment.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default PaymentDetailsModal; 