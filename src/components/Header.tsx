import { LogOut, LayoutDashboard, UserCircle, ClipboardList } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import NotificationBell from './NotificationBell';

const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleProfileClick = () => {
    navigate('/profile');
  };

  const handleDashboardClick = () => {
    navigate('/user');
  };

  // Check if user is on profile page
  const isOnProfilePage = location.pathname === '/profile';

  return (
    <header className="bg-gradient-to-r from-blue-500 to-blue-600 shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/" className="flex-shrink-0 flex items-center">
            <img
              src="/icons/logo.png"
              alt="Coach OS Logo"
              className="h-12 sm:h-16 w-auto"
              loading="lazy"
              decoding="async"
            />
          </Link>

          {/* User controls */}
          {user && (
            <div className="flex items-center space-x-2 sm:space-x-4">
              {/* Desktop Navigation */}
              <div className="hidden md:block">
                <div className="flex items-center space-x-4">
                  <div className="bg-blue-500 bg-opacity-30 rounded-full px-4 py-1.5 text-white font-medium">
                    {user.name}
                  </div>
                  {user.role === 'admin' ? (
                    <>
                      <Link
                        to="/admin"
                        className="px-4 py-2 rounded-md text-sm font-medium text-white hover:bg-white hover:bg-opacity-20 transition duration-150"
                      >
                        Admin Dashboard
                      </Link>
                      <Link
                        to="/admin/list"
                        className="flex items-center px-4 py-2 rounded-md text-sm font-medium text-white hover:bg-white hover:bg-opacity-20 transition duration-150"
                      >
                        <ClipboardList className="h-4 w-4 mr-2" />
                        Client List
                      </Link>
                      <button
                        onClick={handleProfileClick}
                        className="flex items-center px-4 py-2 rounded-md text-sm font-medium text-white hover:bg-white hover:bg-opacity-20 transition duration-150"
                      >
                        <UserCircle className="h-4 w-4 mr-2" />
                        My Profile
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/user"
                        className="flex items-center px-4 py-2 rounded-md text-sm font-medium text-white hover:bg-white hover:bg-opacity-20 transition duration-150"
                      >
                        <LayoutDashboard className="h-4 w-4 mr-2" />
                        Dashboard
                      </Link>
                      <button
                        onClick={handleProfileClick}
                        className="flex items-center px-4 py-2 rounded-md text-sm font-medium text-white hover:bg-white hover:bg-opacity-20 transition duration-150"
                      >
                        <UserCircle className="h-4 w-4 mr-2" />
                        My Profile
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Mobile: Remove profile/dashboard buttons - now in bottom nav */}

              {/* Notification Bell for all users */}
              <NotificationBell />

              <button
                onClick={logout}
                className="flex items-center px-2 sm:px-4 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-blue-700 bg-white hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150"
              >
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;