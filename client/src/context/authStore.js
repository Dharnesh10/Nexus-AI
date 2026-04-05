import { create } from 'zustand';
import { authAPI, userAPI } from '../api/api';

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('nexus_token'),
  isLoading: true,
  isAuthenticated: false,

  // Initialize auth state
  init: async () => {
    const token = localStorage.getItem('nexus_token');
    if (!token) {
      set({ isLoading: false, isAuthenticated: false });
      return;
    }
    try {
      const { data } = await authAPI.getMe();
      set({ user: data.user, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem('nexus_token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },

  register: async (name, email, password) => {
    const { data } = await authAPI.register({ name, email, password });
    localStorage.setItem('nexus_token', data.token);
    set({ user: data.user, token: data.token, isAuthenticated: true });
    return data;
  },

  login: async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('nexus_token', data.token);
    set({ user: data.user, token: data.token, isAuthenticated: true });
    return data;
  },

  googleLogin: async (credential) => {
    const { data } = await authAPI.googleAuth(credential);
    localStorage.setItem('nexus_token', data.token);
    set({ user: data.user, token: data.token, isAuthenticated: true });
    return data;
  },

  logout: async () => {
    try { await authAPI.logout(); } catch {}
    localStorage.removeItem('nexus_token');
    set({ user: null, token: null, isAuthenticated: false });
  },

  updateUser: (updates) => {
    set(state => ({ user: { ...state.user, ...updates } }));
  },

  updatePreferences: async (prefs) => {
    await userAPI.updatePreferences(prefs);
    set(state => ({ user: { ...state.user, preferences: { ...state.user.preferences, ...prefs } } }));
    // Apply theme
    if (prefs.theme) {
      document.documentElement.className = prefs.theme;
    }
  },

  refreshUser: async () => {
    try {
      const { data } = await authAPI.getMe();
      set({ user: data.user });
    } catch {}
  }
}));

export default useAuthStore;