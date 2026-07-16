import { create } from 'zustand';
import { api } from '../api/client';

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,

  async fetchMe() {
    try {
      const { user } = await api('/api/auth/me');
      set({ user, loading: false });
      return user;
    } catch {
      set({ user: null, loading: false });
      return null;
    }
  },

  async login(email, password) {
    const { user } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    set({ user, loading: false });
    return user;
  },

  async logout() {
    await api('/api/auth/logout', { method: 'POST' });
    set({ user: null });
  },
}));
