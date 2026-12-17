import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { authApi } from './api-services/auth';


const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = useAuth.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const { refreshToken, logout, setSession } = useAuth.getState();
    if (!original || error.response?.status !== 401 || !refreshToken || original._retried) {
      return Promise.reject(error);
    }
    original._retried = true;

    try {
      refreshing =
        refreshing ??
        authApi.refresh(refreshToken).then((result) => {
          if (result) {
            setSession(result);
            return result.access_token;
          }
          logout();
          return null;
        });

      const newToken = await refreshing;
      refreshing = null;

      if (!newToken) {
        return Promise.reject(error);
      }

      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch {
      refreshing = null;
      logout();
      return Promise.reject(error);
    }
  },
);

export default api;
