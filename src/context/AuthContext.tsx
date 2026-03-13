import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, register, getAuthUser, saveAuthUser, logout, getCurrentUser } from '../services/authService';
import { AuthUser, LoginCredentials, RegisterData } from '../types';

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshUserData: () => Promise<void>;
  updateUser: (updatedUser: AuthUser) => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Fetch current user data from API
  const fetchCurrentUser = async () => {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      return currentUser;
    } catch (err) {
      console.error('Failed to fetch current user:', err);
      logout();
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    // Check if user is logged in from localStorage
    const authUser = getAuthUser();

    if (authUser) {
      setUser(authUser);
      // Remove background refresh during initial load to speed up login
      // User data is already fresh from login API call
      // fetchCurrentUser().catch(console.error);
    }

    setIsLoading(false);
  }, []);

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      setIsLoading(true);
      setError(null);

      // Clear subscription cache on login to ensure fresh check
      localStorage.removeItem('subscription_status_cache');
      console.log('📊 Cleared subscription cache on login');

      const user = await login(credentials);
      setUser(user);

      // Redirect based on role
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/user');
      }
    } catch (err: any) {
      // Handle email verification redirect
      if (err.requiresVerification) {
        navigate(`/check-email?email=${encodeURIComponent(err.email)}`);
        return;
      }
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (data: RegisterData) => {
    try {
      setIsLoading(true);
      setError(null);
      console.log('Registration data:', { ...data, password: '****' });

      const user = await register(data);
      console.log('User returned from register:', user);
      console.log('User role:', user.role);

      setUser(user);
      console.log('User set in state, redirecting based on role:', user.role);

      // Redirect based on role
      if (user.role === 'admin') {
        console.log('Redirecting to /admin');
        navigate('/admin');
      } else {
        console.log('Redirecting to /user');
        navigate('/user');
      }
    } catch (err: any) {
      // Handle email verification redirect
      if (err.requiresVerification) {
        console.log('Email verification required, redirecting to check-email');
        navigate(`/check-email?email=${encodeURIComponent(err.email)}`);
        return;
      }
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    setUser(null);

    // Clear subscription cache on logout
    localStorage.removeItem('subscription_status_cache');
    console.log('📊 Cleared subscription cache on logout');

    navigate('/login');
  };

  const refreshUserData = async () => {
    try {
      setIsLoading(true);

      // Force a fresh fetch from the API and ignore cached data
      const currentUser = await getCurrentUser();

      // Don't update state if data is identical (prevents re-renders)
      if (JSON.stringify(currentUser) !== JSON.stringify(user)) {
        console.log('User data has changed, updating state');

        // Always update the localStorage with the latest data from the server
        if (currentUser) {
          const tokenData = localStorage.getItem('auth_token');
          if (tokenData) {
            const { token } = JSON.parse(tokenData);
            saveAuthUser(currentUser, token);
          }
        }

        setUser(currentUser);
      } else {
        console.log('User data unchanged, no state update needed');
        // Still update localStorage to ensure cache is fresh
        if (currentUser) {
          const tokenData = localStorage.getItem('auth_token');
          if (tokenData) {
            const { token } = JSON.parse(tokenData);
            saveAuthUser(currentUser, token);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh user data');
    } finally {
      setIsLoading(false);
    }
  };

  const updateUser = (updatedUser: AuthUser) => {
    setUser(updatedUser);
  };

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        error,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
        refreshUserData,
        updateUser,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}