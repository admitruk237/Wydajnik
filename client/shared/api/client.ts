import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { AUTH_ROUTES } from '@/shared/config/apiRoutes';

export const UNAUTHORIZED_STATUS = 401;

export const API_URL = '/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const SESSION_ROUTES = [AUTH_ROUTES.REFRESH, AUTH_ROUTES.LOGIN, AUTH_ROUTES.REGISTER];

function isSessionRequest(url = ''): boolean {
  return SESSION_ROUTES.some((route) => url.includes(route));
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  try {
    await axios.post(`${API_URL}${AUTH_ROUTES.REFRESH}`, {}, { withCredentials: true });
    return true;
  } catch {
    return false;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;

    if (
      error.response?.status === UNAUTHORIZED_STATUS &&
      original &&
      !original._retry &&
      !isSessionRequest(original.url)
    ) {
      original._retry = true;

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const refreshed = await refreshPromise;
      if (refreshed) {
        return apiClient(original);
      }
    }

    return Promise.reject(error);
  }
);
