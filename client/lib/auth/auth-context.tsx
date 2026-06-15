'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  clearTokens,
  getRefreshToken,
  setAccessToken,
  setTokens,
} from './token-store';
import { getMe } from '@/lib/api/users';
import { apiClient, API_URL } from '@/lib/api/client';
import type { CurrentUser, TokenPair } from '@/lib/types';
import axios from 'axios';

interface AuthContextValue {
  user: CurrentUser | null;
  loading: boolean;
  setTokensAndLoadUser: (tokens: TokenPair) => Promise<CurrentUser>;
  refreshUser: () => Promise<CurrentUser | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<CurrentUser | null> => {
    try {
      const me = await getMe();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const setTokensAndLoadUser = useCallback(
    async (tokens: TokenPair): Promise<CurrentUser> => {
      setTokens(tokens);
      const me = await getMe();
      setUser(me);
      return me;
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore network errors on logout
    }
    clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await axios.post<TokenPair>(
          `${API_URL}/auth/refresh`,
          {},
          { headers: { Authorization: `Bearer ${refreshToken}` } },
        );
        if (cancelled) return;
        setTokens(response.data);
        const me = await getMe();
        if (!cancelled) setUser(me);
      } catch {
        if (!cancelled) {
          setAccessToken(null);
          clearTokens();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, setTokensAndLoadUser, refreshUser, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
