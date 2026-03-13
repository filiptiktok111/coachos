import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// Always use the production API URL
const API_URL = 'https://client-api.onrender.com';
console.log('Using API URL:', API_URL);

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false, // Changed from true to false since we're using Bearer token auth
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Add performance timing
    (config as any).metadata = { startTime: new Date() };
    console.log('🚀 Request:', config.method?.toUpperCase(), config.url);

    const tokenData = localStorage.getItem('auth_token');
    if (tokenData) {
      try {
        const { token } = JSON.parse(tokenData);
        if (token && config.headers) {
          config.headers['Authorization'] = `Bearer ${token}`;
          console.log('🔐 Auth token added to request');
        }
      } catch (error) {
        console.error('Error parsing auth token:', error);
      }
    }
    return config;
  },
  (error: AxiosError) => {
    console.error('❌ Request error:', error.message);
    return Promise.reject(error);
  }
);

// Add response interceptor to handle common errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // Calculate request duration for performance monitoring
    const startTime = (response.config as any).metadata?.startTime;
    if (startTime) {
      const duration = new Date().getTime() - startTime.getTime();
      console.log(`✅ Response: ${response.status} ${response.config.url} (${duration}ms)`);
    } else {
      console.log(`✅ Response: ${response.status} ${response.config.url}`);
    }
    return response;
  },
  (error: AxiosError) => {
    // Calculate request duration even for errors
    const startTime = (error.config as any)?.metadata?.startTime;
    if (startTime) {
      const duration = new Date().getTime() - startTime.getTime();
      console.error(`❌ Response error: ${error.response?.status} ${error.config?.url} (${duration}ms)`, error.message);
    } else {
      console.error(`❌ Response error: ${error.response?.status} ${error.config?.url}`, error.message);
    }
    console.error('Response data:', error.response?.data);

    const { response } = error;

    // Handle token expiration (but NOT login/register failures)
    if (response && response.status === 401) {
      const requestUrl = error.config?.url || '';
      // Don't redirect for auth endpoints - let the error propagate to show the message
      if (!requestUrl.includes('/api/auth/')) {
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default api; 