import axios from 'axios';

// Single, centralized API client. Every page imports this instead of calling fetch/axios directly.
const api = axios.create({ baseURL: '/api' });

// --- Dev user switcher (stub auth) ---
// The backend stub reads the `x-user-id` header (defaults to user 1 when absent).
const DEV_USER_KEY = 'devUserId';
export const getDevUserId = () => localStorage.getItem(DEV_USER_KEY) || '';
export const setDevUserId = (id) =>
  id ? localStorage.setItem(DEV_USER_KEY, String(id)) : localStorage.removeItem(DEV_USER_KEY);

api.interceptors.request.use((config) => {
  const devUserId = getDevUserId();
  if (devUserId) config.headers['x-user-id'] = devUserId;

  // TODO (Member 1): when real auth lands, send the JWT here instead, e.g.
  // const token = localStorage.getItem('token');
  // if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
