import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

console.log('[API] Initializing API client with base URL:', API_BASE_URL);
console.log('[API] Environment variable EXPO_PUBLIC_API_URL:', process.env.EXPO_PUBLIC_API_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(async (config) => {
  console.log('[API] Making request:', {
    method: config.method?.toUpperCase(),
    url: config.url,
    baseURL: config.baseURL,
  });
  
  const token = await SecureStore.getItemAsync('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('[API] Token attached to request');
  } else {
    console.log('[API] No token found, making unauthenticated request');
  }
  return config;
});

// Handle token refresh on 401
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
        const refreshToken = await SecureStore.getItemAsync('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
            refreshToken,
          });

          const { accessToken } = response.data.data;
          await SecureStore.setItemAsync('accessToken', accessToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;

          console.log('[API] Token refreshed, retrying request');
          return api(originalRequest);
        }
      } catch (refreshError) {
        console.error('[API] Token refresh failed');
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
        // Navigate to login - handled by auth store
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
