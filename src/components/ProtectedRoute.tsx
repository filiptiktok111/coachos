import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  console.log('ProtectedRoute - Current path:', location.pathname);
  console.log('ProtectedRoute - Allowed roles:', allowedRoles);
  console.log('ProtectedRoute - User:', user);
  console.log('ProtectedRoute - Is authenticated:', isAuthenticated);
  
  if (user) {
    console.log('ProtectedRoute - User role:', user.role);
    console.log('ProtectedRoute - Role allowed:', allowedRoles.includes(user.role));
  }

  if (!isAuthenticated) {
    // Not logged in, redirect to login page
    console.log('ProtectedRoute - Not authenticated, redirecting to login');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user && !allowedRoles.includes(user.role)) {
    // User doesn't have required role, redirect to appropriate dashboard
    console.log('ProtectedRoute - User does not have required role, redirecting');
    return <Navigate to={user.role === 'admin' ? '/admin' : '/user'} replace />;
  }

  console.log('ProtectedRoute - User has required role, rendering children');
  return <>{children}</>;
};

export default ProtectedRoute;