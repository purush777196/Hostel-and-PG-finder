import axios from 'axios';

export const AUTH_TOKEN_KEY = 'token';
export const AUTH_UNAUTHORIZED_EVENT = 'auth:unauthorized';

// Get base URL from environment or default to local backend
const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: automatically attach Bearer token when present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: centralized error formatting and 401 session expiry handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const hadAuthHeader = Boolean(error.config?.headers?.Authorization);

    if (status === 401 && hadAuthHeader) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
    }

    const errorDetails = {
      message: error.response?.data?.message || error.message || 'Network Error',
      status,
      data: error.response?.data,
    };
    return Promise.reject(errorDetails);
  }
);

export default api;
