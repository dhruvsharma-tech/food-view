import { create } from 'zustand';
import { api } from '../api/client.js';

export const useAuthStore = create((set, get) => ({
  user: null,
  loading: true,
  error: null,
  restore: async () => {
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, error: null, loading: false });
      return data.user;
    } catch {
      set({ user: null, error: null, loading: false });
      return null;
    }
  },
  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    set({ user: data.user, error: null, loading: false });
    return data.user;
  },
  register: async (details) => {
    const { data } = await api.post('/auth/register', details);
    set({ user: data.user, error: null, loading: false });
    return data.user;
  },
  logout: async () => {
    await api.post('/auth/logout');
    set({ user: null, error: null });
  },
  setUser: (user) => set({ user }),
  isPartner: () => get().user?.role === 'FOOD_PARTNER',
}));
