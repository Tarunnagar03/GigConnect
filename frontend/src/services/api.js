import axios from 'axios';

// ─── Smart base URL ───────────────────────────────────────────────
// VITE_API_URL is "/api" (relative) in dev so Vite proxies to backend.
// This means the same build works from localhost AND from any VS Code
// port-forwarded / ngrok URL — mobile included.
const rawBase = import.meta.env.VITE_API_URL || '/api';
const BASE_URL = rawBase.startsWith('http')
  ? rawBase
  : `${window.location.origin}${rawBase}`;

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request Interceptor — attach token ───────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('gigconnect_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor — handle errors globally ────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url    = error.config?.url || '';
    const is401  = error.response?.status === 401;

    // Always clear a stale token on any 401
    if (is401) {
      localStorage.removeItem('gigconnect_token');
    }

    // Only redirect to /login if this was NOT the session-restore call (/auth/me)
    // — that call returning null just means "not logged in", handled silently.
    if (is401 && !url.includes('/auth/me')) {
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
