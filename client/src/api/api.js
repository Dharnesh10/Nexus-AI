import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 60000, // 60s for AI responses
  headers: { 'Content-Type': 'application/json' }
});

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('nexus_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle 401 / token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      try {
        const { data } = await axios.post(
          `${import.meta.env.VITE_API_URL || '/api'}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        localStorage.setItem('nexus_token', data.token);
        originalRequest.headers.Authorization = `Bearer ${data.token}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem('nexus_token');
        window.location.href = '/auth';
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// ── Auth ─────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleAuth: (credential) => api.post('/auth/google', { credential }),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
};

// ── Chats ─────────────────────────────────────────────────────────
export const chatAPI = {
  getAll: () => api.get('/chats'),
  create: (data) => api.post('/chats', data),
  getById: (id) => api.get(`/chats/${id}`),
  delete: (id) => api.delete(`/chats/${id}`),
  deleteAll: () => api.delete('/chats'),
  rename: (id, title) => api.patch(`/chats/${id}/rename`, { title }),
  togglePin: (id) => api.patch(`/chats/${id}/pin`),
  share: (id) => api.post(`/chats/${id}/share`),
  unshare: (id) => api.delete(`/chats/${id}/share`),
  getShared: (shareId) => api.get(`/chats/shared/${shareId}`),
};

// ── Messages ──────────────────────────────────────────────────────
export const messageAPI = {
  send: (chatId, data) => api.post(`/messages/${chatId}`, data),
  generateImage: (chatId, prompt) => api.post(`/messages/${chatId}/generate-image`, { prompt }),
  getMessages: (chatId, params) => api.get(`/messages/${chatId}`, { params }),
};

// ── Plans & Payments ──────────────────────────────────────────────
export const planAPI = {
  getPlans: () => api.get('/plans'),
};

export const paymentAPI = {
  createOrder: (plan, billing) => api.post('/payments/create-order', { plan, billing }),
  verify: (data) => api.post('/payments/verify', data),
  getHistory: () => api.get('/payments/history'),
};

// ── User ──────────────────────────────────────────────────────────
export const userAPI = {
  updatePreferences: (data) => api.patch('/users/preferences', data),
  updateProfile: (data) => api.patch('/users/profile', data),
  changePassword: (data) => api.patch('/users/password', data),
  clearMemory: () => api.delete('/users/memory'),
  getRateStatus: () => api.get('/users/rate-status'),
  activateDevPlan: () => api.post('/users/dev-plan'),
};

// ── Upload ────────────────────────────────────────────────────────
export const uploadAPI = {
  uploadFile: (file, onProgress) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded * 100) / e.total))
    });
  }
};