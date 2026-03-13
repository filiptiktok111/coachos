import React from 'react';
import { Users, MessageCircle, User, ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export type AdminTab = 'clients' | 'messaging' | 'list' | 'profile';

interface AdminBottomNavProps {
    activeTab: AdminTab;
    onTabChange: (tab: AdminTab) => void;
    clientNotifications?: number;
    messagingNotifications?: number;
}

const AdminBottomNav: React.FC<AdminBottomNavProps> = ({
    activeTab,
    onTabChange,
    clientNotifications = 0,
    messagingNotifications = 0
}) => {
    const navigate = useNavigate();

    const tabs = [
        { id: 'clients' as AdminTab, label: 'Clients', icon: Users, badge: clientNotifications },
        { id: 'messaging' as AdminTab, label: 'Messages', icon: MessageCircle, badge: messagingNotifications, isDot: true },
        { id: 'list' as AdminTab, label: 'List', icon: ClipboardList },
        { id: 'profile' as AdminTab, label: 'Profile', icon: User },
    ];

    return (
        <nav
            className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50 md:hidden pb-2"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)' }}
        >
            <div className="flex items-center justify-around h-16">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    // Explicitly check if badge exists and is greater than 0
                    const showBadge = typeof tab.badge === 'number' && tab.badge > 0;

                    return (
                        <button
                            key={tab.id}
                            onClick={() => {
                                if (tab.id === 'profile') {
                                    navigate('/profile');
                                } else if (tab.id === 'list') {
                                    navigate('/admin/list');
                                } else {
                                    // Simple tab change - like original working version
                                    onTabChange(tab.id);
                                }
                            }}
                            className={`flex flex-col items-center justify-center py-2 px-4 flex-1 transition-colors relative ${isActive ? 'text-blue-600' : 'text-gray-500'
                                }`}
                        >
                            <div className="relative">
                                <Icon className={`h-6 w-6 ${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
                                {showBadge && (
                                    tab.isDot ? (
                                        <span className="absolute -top-0.5 -right-0.5 bg-red-500 rounded-full h-2.5 w-2.5" />
                                    ) : (
                                        <span className="absolute -top-1 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                                            {tab.badge! > 9 ? '9+' : tab.badge}
                                        </span>
                                    )
                                )}
                            </div>
                            <span className={`text-xs mt-1 ${isActive ? 'text-blue-600 font-medium' : 'text-gray-500'}`}>
                                {tab.label}
                            </span>
                            {isActive && (
                                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-16 h-1 bg-blue-600 rounded-t-full" />
                            )}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};

export default AdminBottomNav;
