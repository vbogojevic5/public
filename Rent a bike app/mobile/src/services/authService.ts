import api from './api';
import * as storage from './storage';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string | null;
  role: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const login = async (email: string, password: string): Promise<LoginResponse> => {
  const response = await api.post<{ success: boolean; data: LoginResponse }>('/auth/login', {
    email,
    password,
  });

  const { accessToken, refreshToken, user } = response.data.data;
  await storage.setItem('accessToken', accessToken);
  await storage.setItem('refreshToken', refreshToken);

  return response.data.data;
};

export const register = async (data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  dateOfBirth?: string;
}): Promise<User> => {
  try {
    console.log('[authService] Sending registration request to:', '/auth/register');
    console.log('[authService] Request data:', {
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      hasPhone: !!data.phone,
    });
    
    const response = await api.post<{ success: boolean; data: User }>('/auth/register', data);
    
    console.log('[authService] Registration response received:', {
      success: response.data.success,
      userId: response.data.data?.id,
    });
    
    return response.data.data;
  } catch (error: any) {
    console.error('[authService] Registration API error:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      method: error.config?.method,
    });
    throw error;
  }
};

export const logout = async () => {
  await storage.deleteItem('accessToken');
  await storage.deleteItem('refreshToken');
};

export const getCurrentUser = async (): Promise<User | null> => {
  console.log('[authService] getCurrentUser called');
  try {
    console.log('[authService] making API call to /auth/me...');
    const response = await api.get<{ success: boolean; data: User }>('/auth/me');
    console.log('[authService] /auth/me response received');
    return response.data.data;
  } catch (error: any) {
    console.log('[authService] getCurrentUser error:', error?.message || 'unknown');
    return null;
  }
};
