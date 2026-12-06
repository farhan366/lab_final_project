import axios from 'axios';

// Single, centralized API client. Every page imports this instead of calling fetch/axios directly.
const api = axios.create({ baseURL: '/api' });

// --- Auth token (Member 1) ---
const TOKEN_KEY = 'token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Any 401 outside the login page (missing/expired/invalid token) => clear session and go to /login.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const onLogin = window.location.pathname === '/login';
    if (err.response?.status === 401 && !onLogin) {
      const expired = err.response.data?.code === 'TOKEN_EXPIRED';
      clearToken();
      window.location.assign(expired ? '/login?expired=1' : '/login');
    }
    return Promise.reject(err);
  }
);

export default api;
