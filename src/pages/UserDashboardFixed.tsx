import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import { Dumbbell, Utensils, Pill as Pills, User, TrendingUp, MessageCircle, ChevronDown, ChevronUp, ClipboardList } from 'lucide-react';
import PlanModal from '../components/PlanModal';
import ProgressTracker from '../components/ProgressTracker';
import UserChatInterface from '../components/UserChatInterface';
import { updateUserProgress, getFreshPlanData } from '../services/authService';
import { countUnreadNotifications, markNotificationsAsRead } from '../services/notificationService';
import { UserMeasurements, ProgressPhotos, PlanType } from '../types';
import NotificationBadge from '../components/NotificationBadge';

const UserDashboard: React.FC = () => {
  const { user, refreshUserData } = useAuth();
  
  // 🚀 ADDED: WebSocket hooks for real-time notifications
  const { 
    onNewNotification, 
    offNewNotification, 
    onNotificationCountUpdate, 
    offNotificationCountUpdate 
  } = useWebSocket();
  
  const [selectedPlan, setSelectedPlan] = useState<{
    type: PlanType;
    title: string;
    content: string;
    icon: React.ElementType;
    color: string;
    description: string;
  } | null>(null);
  const [planNotifications, setPlanNotifications] = useState({
    workout: 0,
    meal: 0,
    supplement: 0
  });
  const [planContents, setPlanContents] = useState({
    workout: '',
    meal: '',
    supplement: ''
  });
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [isChatExpanded, setIsChatExpanded] = useState(false);
  const [isProgressExpanded, setIsProgressExpanded] = useState(false);
  const [isPlansExpanded, setIsPlansExpanded] = useState(true);
  
  // Initialize plan contents from user data when available
  useEffect(() => {
    if (user) {
      setPlanContents({
        workout: user.workoutPlan || '',
        meal: user.mealPlan || '',
        supplement: user.supplementPlan || ''
      });
    }
  }, [user]);

  // Function to fetch fresh plan content from server
  const refreshPlanData = async (planType: 'workout' | 'meal' | 'supplement') => {
    if (!user) return;
    
    try {
      console.log(`Fetching fresh ${planType} plan data`);
      const freshContent = await getFreshPlanData(user.id, planType);
      
      // Update the specific plan content only
      setPlanContents(prev => ({
        ...prev,
        [planType]: freshContent
      }));
    } catch (err) {
      console.error(`Failed to fetch ${planType} plan data:`, err);
    }
  };
  
  // Function to fetch notifications
  const fetchNotifications = async () => {
    if (!user) return;
    
    try {
      setLoadingNotifications(true);
      const notifs = await countUnreadNotifications(user.id);
      console.log('Fetched notifications:', notifs);
      
      // Check if there are new notifications for specific plan types and refresh only those plans
      if (notifs.workout > 0 && planNotifications.workout === 0) {
        refreshPlanData('workout');
      }
      if (notifs.meal > 0 && planNotifications.meal === 0) {
        refreshPlanData('meal');
      }
      if (notifs.supplement > 0 && planNotifications.supplement === 0) {
        refreshPlanData('supplement');
      }
      
      setPlanNotifications({
        workout: notifs.workout || 0,
        meal: notifs.meal || 0,
        supplement: notifs.supplement || 0
      });
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoadingNotifications(false);
    }
  };
  
  useEffect(() => {
    document.title = 'User Dashboard';
    
    if (user) {
      fetchNotifications();
    }
  }, [user]);
  
  // 🚀 FIXED: WebSocket for real-time notifications instead of polling
  useEffect(() => {
    if (!user) return;
    
    console.log('Setting up WebSocket notifications for UserDashboard');
    
    // Listen for real-time notification updates
    onNewNotification((notification: any) => {
      console.log('Received new notification via WebSocket:', notification);
      // Refresh notifications when new ones arrive
      fetchNotifications();
    });

    onNotificationCountUpdate((counts: any) => {
      console.log('Received notification count update via WebSocket:', counts);
      setPlanNotifications({
        workout: counts.workout || 0,
        meal: counts.meal || 0,
        supplement: counts.supplement || 0
      });
    });
    
    return () => {
      console.log('Cleaning up WebSocket notification listeners');
      offNewNotification();
      offNotificationCountUpdate();
    };
  }, [user]);

  // Rest of the component logic...
  const plans = [
    {
      type: 'workout' as PlanType,
      title: 'Workout Plan',
      content: planContents.workout || user?.workoutPlan || '',
      icon: Dumbbell,
      color: 'from-blue-500 to-blue-600',
      description: 'Access your personalized workout routine designed to meet your fitness goals',
      notifications: planNotifications.workout
    },
    {
      type: 'meal' as PlanType,
      title: 'Meal Plan',
      content: planContents.meal || user?.mealPlan || '',
      icon: Utensils,
      color: 'from-green-500 to-green-600',
      description: 'Review your nutrition plan tailored to support your fitness journey',
      notifications: planNotifications.meal
    },
    {
      type: 'supplement' as PlanType,
      title: 'Supplement Plan',
      content: planContents.supplement || user?.supplementPlan || '',
      icon: Pills,
      color: 'from-purple-500 to-purple-600',
      description: 'View recommended supplements to enhance your nutrition and performance',
      notifications: planNotifications.supplement
    },
  ];

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
      <Header />
      
      <main className="container mx-auto py-8 px-4 sm:px-6 flex-grow">
        <div>
          <div className="flex items-center mb-8">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-3 rounded-full">
              <User className="h-8 w-8 text-white" />
            </div>
            <div className="ml-4">
              <h1 className="text-3xl font-bold text-gray-900">
                Welcome, {user.name} 🚀
              </h1>
              <p className="text-gray-600 mt-1">
                Real-time notifications via WebSocket! No more polling.
              </p>
            </div>
          </div>
          
          {/* Plans Section with Real-time Notifications */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 mb-8">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-10 h-10 rounded-lg flex items-center justify-center">
                    <ClipboardList className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="ml-3 text-2xl font-bold text-gray-900">
                    Fitness Plans ⚡
                  </h2>
                </div>
                <div className="flex items-center">
                  {Object.values(planNotifications).reduce((sum, count) => sum + count, 0) > 0 && (
                    <NotificationBadge 
                      count={Object.values(planNotifications).reduce((sum, count) => sum + count, 0)} 
                      className="mr-3" 
                    />
                  )}
                </div>
              </div>
              
              <div className="mt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {plans.map((plan) => {
                    const Icon = plan.icon;
                    return (
                      <div
                        key={plan.type}
                        className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow overflow-hidden border border-gray-100"
                      >
                        <div className={`bg-gradient-to-r ${plan.color} h-2`} />
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className={`bg-gradient-to-r ${plan.color} w-14 h-14 rounded-xl flex items-center justify-center`}>
                              <Icon className="h-7 w-7 text-white" />
                            </div>
                            <NotificationBadge count={plan.notifications} showText={true} />
                          </div>
                          <h2 className="text-2xl font-bold text-gray-900 mb-2">
                            {plan.title}
                          </h2>
                          <p className="text-gray-600 mb-5 h-12">
                            {plan.description}
                          </p>
                          <div className="bg-gray-50 px-4 py-3 rounded-lg mb-4">
                            <p className="text-sm text-gray-500">
                              {plan.content
                                ? 'Plan is ready and available for viewing'
                                : 'No plan has been assigned yet'}
                            </p>
                          </div>
                          <button
                            onClick={() => setSelectedPlan(plan)}
                            disabled={!plan.content}
                            className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
                              plan.content
                                ? `bg-gradient-to-r ${plan.color} text-white hover:opacity-90`
                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            {plan.content ? 'View Plan' : 'Not Available'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      
      {/* Plan Modal */}
      {selectedPlan && (
        <PlanModal
          isOpen={!!selectedPlan}
          onClose={() => setSelectedPlan(null)}
          plan={selectedPlan}
        />
      )}
    </div>
  );
};

export default UserDashboard; 