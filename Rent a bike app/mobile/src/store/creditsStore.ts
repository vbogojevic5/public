import { create } from 'zustand';
import api from '../services/api';
import { API_ENDPOINTS } from '../utils/constants';

interface CreditsState {
  balance: number | null;
  isLoading: boolean;
  fetchBalance: () => Promise<number>;
}

export const useCreditsStore = create<CreditsState>((set, get) => ({
  balance: null,
  isLoading: false,

  fetchBalance: async () => {
    set({ isLoading: true });
    try {
      const response = await api.get<{ success: boolean; data: { balance: string } }>(
        API_ENDPOINTS.PAYMENTS.CREDITS.BALANCE
      );
      const balance = parseFloat(response.data.data?.balance ?? '0');
      set({ balance, isLoading: false });
      return balance;
    } catch {
      set({ balance: null, isLoading: false });
      return 0;
    }
  },
}));
