import { create } from 'zustand';
import api from '../services/api';

interface Rental {
  id: string;
  userId: string;
  bikeId: string;
  startTime: string;
  endTime: string | null;
  status: string;
  totalPrice: string | null;
  bike: {
    id: string;
    bikeCode: string;
    type: string;
    pricePerHour: string;
    startingPrice?: string;
  };
  
  elapsedSeconds?: number;
  
  currentPrice?: string;
  
  pausedAt?: string | null;
}

interface RentalState {
  activeRental: Rental | null;
  isLoading: boolean;
  checkActiveRental: () => Promise<void>;
  startRental: (qrData: string, latitude: number, longitude: number) => Promise<void>;
  endRental: (rentalId: string, latitude: number, longitude: number, photoUrl?: string) => Promise<void>;
  pauseRental: (rentalId: string, latitude: number, longitude: number) => Promise<void>;
  resumeRental: (rentalId: string) => Promise<void>;
  getRentalHistory: () => Promise<Rental[]>;
}

export const useRentalStore = create<RentalState>((set) => ({
  activeRental: null,
  isLoading: false,

  checkActiveRental: async () => {
    try {
      const response = await api.get('/rentals/active');
      if (response.data.data) {
        set({ activeRental: response.data.data });
      } else {
        set({ activeRental: null });
      }
    } catch {
      set({ activeRental: null });
    }
  },

  startRental: async (qrData: string, latitude: number, longitude: number) => {
    try {
      const response = await api.post('/rentals/start', {
        qrData,
        latitude,
        longitude,
      });
      set({ activeRental: response.data.data });
    } catch (error) {
      throw error;
    }
  },

  endRental: async (rentalId: string, latitude: number, longitude: number, photoUrl?: string) => {
    try {
      await api.post('/rentals/end', {
        rentalId,
        latitude,
        longitude,
        photoUrl,
      });
      set({ activeRental: null });
    } catch (error) {
      throw error;
    }
  },

  pauseRental: async (rentalId: string, latitude: number, longitude: number) => {
    try {
      const response = await api.post(`/rentals/${rentalId}/pause`, {
        latitude,
        longitude,
      });
      set({ activeRental: response.data.data });
    } catch (error) {
      throw error;
    }
  },

  resumeRental: async (rentalId: string) => {
    try {
      const response = await api.post(`/rentals/${rentalId}/resume`);
      set({ activeRental: response.data.data });
    } catch (error) {
      throw error;
    }
  },

  getRentalHistory: async () => {
    try {
      const response = await api.get('/rentals/history');
      return response.data.data;
    } catch {
      return [];
    }
  },
}));
