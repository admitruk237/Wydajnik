import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { AUTH_ROUTES } from '@/shared/config/apiRoutes';

// Always same-origin: next.config.mjs proxies /api/* to the real backend
// server-side, so the browser only ever talks to this app's own domain —
// auth cookies stay first-party instead of cross-site (Safari/iOS blocks
// cross-site cookies outright, breaking login there otherwise).
export const API_URL = '/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  try {
    await axios.post(
      `${API_URL}${AUTH_ROUTES.REFRESH}`,
      {},
      { withCredentials: true },
    );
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
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes(AUTH_ROUTES.REFRESH) &&
      !original.url?.includes(AUTH_ROUTES.LOGIN) &&
      !original.url?.includes(AUTH_ROUTES.REGISTER)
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
  },
);
