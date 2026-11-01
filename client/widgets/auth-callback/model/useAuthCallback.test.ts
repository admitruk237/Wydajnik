import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { useAuthCallback } from './useAuthCallback';
import * as userApi from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

vi.mock('@/entities/user', async () => {
  const actual = await vi.importActual<typeof userApi>('@/entities/user');
  return {
    ...actual,
    getMe: vi.fn(),
  };
});

vi.mock('@/i18n/navigation', () => ({
  useRouter: vi.fn(),
}));

describe('useAuthCallback', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue({ replace } as any);
  });

  it('fetches fresh user data even when the cache holds a stale null from a prior logout', async () => {
    vi.mocked(userApi.getMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'A',
      provider: 'local',
      onboardingCompleted: true,
      hasEntries: false,
    });

    // Mirrors production's Providers config (staleTime: Infinity) and the
    // state useLogoutMutation leaves behind (setQueryData(meQueryKey, null)).
    const staleQueryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity } },
    });
    staleQueryClient.setQueryData(userApi.meQueryKey, null);
    function wrapper({ children }: { children: ReactNode }) {
      return createElement(QueryClientProvider, { client: staleQueryClient }, children);
    }

    const { result } = renderHook(() => useAuthCallback(), { wrapper });

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/dashboard');
    });
    expect(userApi.getMe).toHaveBeenCalled();
    expect(result.current.error).toBe(false);
  });
});
