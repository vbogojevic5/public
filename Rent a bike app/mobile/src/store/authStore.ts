import { create } from 'zustand';
import { User } from '../services/authService';
import * as authService from '../services/authService';
import * as pushNotifications from '../services/pushNotifications';

console.log('[AuthStore] Module loaded');

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email: string, password: string) => {
    console.log('[AuthStore] login called');
    try {
      const response = await authService.login(email, password);
      console.log('[AuthStore] login successful');
      set({ user: response.user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      console.log('[AuthStore] login failed:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (data) => {
    console.log('[AuthStore] register called');
    try {
      await authService.register(data);
      
      await authService.login(data.email, data.password);
      const user = await authService.getCurrentUser();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      console.log('[AuthStore] register failed:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    console.log('[AuthStore] logout called');
    await pushNotifications.unregisterPushTokenFromBackend();
    await authService.logout();
    set({ user: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    console.log('[AuthStore] checkAuth started');
    try {
      console.log('[AuthStore] calling getCurrentUser...');
      const user = await authService.getCurrentUser();
      console.log('[AuthStore] getCurrentUser returned:', user ? 'user found' : 'no user');
      set({ user, isAuthenticated: !!user, isLoading: false });
      console.log('[AuthStore] checkAuth completed, isLoading set to false');
    } catch (error) {
      console.log('[AuthStore] checkAuth error:', error);
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
