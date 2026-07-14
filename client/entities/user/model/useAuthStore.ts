import { create } from 'zustand';
import axios from 'axios';
import { apiClient, API_URL } from '@/shared/api/client';
import {
  clearTokens,
  getRefreshToken,
  setAccessToken,
  setTokens,
} from '@/shared/lib/token-store';
import { getMe } from '../api/users';
import type { CurrentUser, TokenPair } from './types';

interface AuthState {
  user: CurrentUser | null;
  loading: boolean;
  hasBootstrapped: boolean;
  setTokensAndLoadUser: (tokens: TokenPair) => Promise<CurrentUser>;
  refreshUser: () => Promise<CurrentUser | null>;
  signOut: () => Promise<void>;
  initAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,
  hasBootstrapped: false,

  setTokensAndLoadUser: async (tokens: TokenPair): Promise<CurrentUser> => {
    setTokens(tokens);
    const me = await getMe();
    set({ user: me });
    return me;
  },

  refreshUser: async (): Promise<CurrentUser | null> => {
    try {
      const me = await getMe();
      set({ user: me });
      return me;
    } catch {
      set({ user: null });
      return null;
    }
  },

  signOut: async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore network errors on logout
    }
    clearTokens();
    set({ user: null });
  },

  // Bootstrap-on-mount: refresh token -> getMe(). Invoked once from
  // app/providers.tsx. Guarded so React StrictMode's double-invoke in dev
  // doesn't fire the network calls twice.
  initAuth: async (): Promise<void> => {
    if (get().hasBootstrapped) return;
    set({ hasBootstrapped: true });

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      set({ loading: false });
      return;
    }

    try {
      const response = await axios.post<TokenPair>(
        `${API_URL}/auth/refresh`,
        {},
        { headers: { Authorization: `Bearer ${refreshToken}` } },
      );
      setTokens(response.data);
      const me = await getMe();
      set({ user: me });
    } catch {
      setAccessToken(null);
      clearTokens();
    } finally {
      set({ loading: false });
    }
  },
}));
