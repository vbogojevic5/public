import axios from 'axios';
import { Platform } from 'react-native';
import * as storage from './storage';


const getApiUrl = () => {
  
  if (Platform.OS === 'web') {
    return 'http://localhost:5000/api';
  }
  
  
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  
  
  if (Platform.OS === 'android') {
    
    return 'http://10.0.2.2:5000/api';
  } else {
    
    return 'http://localhost:5000/api';
  }
};

const API_BASE_URL = getApiUrl();

console.log('[API] Platform:', Platform.OS);
console.log('[API] Initializing API client with base URL:', API_BASE_URL);
console.log('[API] Environment variable EXPO_PUBLIC_API_URL:', process.env.EXPO_PUBLIC_API_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});


api.interceptors.request.use(async (config) => {
  console.log('[API] Making request:', {
    method: config.method?.toUpperCase(),
    url: config.url,
    baseURL: config.baseURL,
  });
  
  
  const isAuthEndpoint = config.url?.startsWith('/auth/login') || 
                         config.url?.startsWith('/auth/register') || 
                         config.url?.startsWith('/auth/refresh-token');
  
  if (!isAuthEndpoint) {
    const token = await storage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('[API] Token attached to request');
    } else {
      console.log('[API] No token found, making unauthenticated request');
    }
  } else {
    console.log('[API] Auth endpoint - skipping token attachment');
  }
  return config;
});


api.interceptors.response.use(
  (response) => {
    console.log('[API] Response:', {
      url: response.config.url,
      status: response.status,
      method: response.config.method,
    });
    return response;
  },
  async (error) => {
    console.error('[API] Request error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    });

    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      console.log('[API] Attempting token refresh...');

      try {
        const refreshToken = await storage.getItem('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
            refreshToken,
          });

          const { accessToken } = response.data.data;
          await storage.setItem('accessToken', accessToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;

          console.log('[API] Token refreshed, retrying request');
          return api(originalRequest);
        }
      } catch (refreshError) {
        console.error('[API] Token refresh failed');
        await storage.deleteItem('accessToken');
        await storage.deleteItem('refreshToken');
        
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
