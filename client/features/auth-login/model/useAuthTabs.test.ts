import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { mockOf } from '@/testing/mockOf';
import { toast } from 'sonner';
import { useAuthTabs } from './useAuthTabs';
import * as userApi from '@/entities/user';
import { useRouter } from '@/shared/i18n/navigation';
import { useLoginMutation } from './useLoginMutation';
import { useRegisterMutation } from './useRegisterMutation';
import { useForgotPasswordMutation } from './useForgotPasswordMutation';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/entities/user', async () => {
  const actual = await vi.importActual<typeof userApi>('@/entities/user');
  return {
    ...actual,
    useMeQuery: vi.fn(),
    getMe: vi.fn(),
  };
});

vi.mock('@/shared/i18n/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('./useLoginMutation', () => ({
  useLoginMutation: vi.fn(),
}));

vi.mock('./useRegisterMutation', () => ({
  useRegisterMutation: vi.fn(),
}));

vi.mock('./useForgotPasswordMutation', () => ({
  useForgotPasswordMutation: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

const serverError = {
  isAxiosError: true,
  response: { status: 401, data: { message: 'Invalid credentials' } },
};

const networkError = {
  isAxiosError: true,
  message: 'Network Error',
  request: {},
};

describe('useAuthTabs', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue(mockOf({ replace }));
    vi.mocked(userApi.useMeQuery).mockReturnValue(mockOf({ data: undefined, isPending: false }));
    vi.mocked(useRegisterMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));
    vi.mocked(useForgotPasswordMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));
    vi.mocked(useLoginMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));
  });

  it('redirects to the post-auth route on successful login', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useLoginMutation).mockReturnValue(mockOf({ mutateAsync }));
    vi.mocked(userApi.getMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'A',
      provider: 'local',
      onboardingCompleted: true,
      hasEntries: false,
    });

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleLogin({ email: 'a@b.com', password: 'secret1' });
    });

    expect(mutateAsync).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret1' });
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });

  it('shows the server-error toast when login fails with a response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(serverError);
    vi.mocked(useLoginMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleLogin({ email: 'a@b.com', password: 'wrong' });
    });

    expect(toast.error).toHaveBeenCalledWith('loginError');
  });

  it('shows the network-error toast when login fails with no response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(networkError);
    vi.mocked(useLoginMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleLogin({ email: 'a@b.com', password: 'wrong' });
    });

    expect(toast.error).toHaveBeenCalledWith('networkError');
  });

  it('redirects to the post-auth route on successful registration', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useRegisterMutation).mockReturnValue(mockOf({ mutateAsync }));
    vi.mocked(userApi.getMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'A',
      provider: 'local',
      onboardingCompleted: false,
      hasEntries: false,
    });

    const { result } = renderHook(() => useAuthTabs('register'), { wrapper });
    await act(async () => {
      await result.current.handleRegister({
        email: 'a@b.com',
        password: 'secret123',
        displayName: 'A',
      });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      email: 'a@b.com',
      password: 'secret123',
      displayName: 'A',
    });
    expect(replace).toHaveBeenCalledWith('/onboarding');
  });

  it('shows the server-error toast when registration fails with a response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(serverError);
    vi.mocked(useRegisterMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useAuthTabs('register'), { wrapper });
    await act(async () => {
      await result.current.handleRegister({
        email: 'a@b.com',
        password: 'secret123',
        displayName: '',
      });
    });

    expect(toast.error).toHaveBeenCalledWith('registerError');
  });

  it('shows the network-error toast when registration fails with no response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(networkError);
    vi.mocked(useRegisterMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useAuthTabs('register'), { wrapper });
    await act(async () => {
      await result.current.handleRegister({
        email: 'a@b.com',
        password: 'secret123',
        displayName: '',
      });
    });

    expect(toast.error).toHaveBeenCalledWith('networkError');
  });

  it('fetches fresh user data on login even when the cache holds a stale null from a prior logout', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useLoginMutation).mockReturnValue(mockOf({ mutateAsync }));
    vi.mocked(userApi.getMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'A',
      provider: 'local',
      onboardingCompleted: true,
      hasEntries: false,
    });

    const staleQueryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity } },
    });
    staleQueryClient.setQueryData(userApi.meQueryKey, null);
    function staleWrapper({ children }: { children: ReactNode }) {
      return createElement(QueryClientProvider, { client: staleQueryClient }, children);
    }

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper: staleWrapper });
    await act(async () => {
      await result.current.handleLogin({ email: 'a@b.com', password: 'secret1' });
    });

    expect(userApi.getMe).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });

  it('redirects immediately if the user is already authenticated', () => {
    vi.mocked(userApi.useMeQuery).mockReturnValue(
      mockOf({
        data: {
          id: 'u1',
          email: 'a@b.com',
          displayName: 'A',
          provider: 'local',
          onboardingCompleted: true,
          hasEntries: false,
        },
        isPending: false,
      })
    );

    renderHook(() => useAuthTabs('login'), { wrapper });

    expect(replace).toHaveBeenCalledWith('/dashboard');
  });

  it('requests a reset link, shows a success toast, and returns to the login tab', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useForgotPasswordMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    act(() => {
      result.current.setTab('forgot-password');
    });
    await act(async () => {
      await result.current.handleForgotPassword({ email: 'a@b.com' });
    });

    expect(mutateAsync).toHaveBeenCalledWith({ email: 'a@b.com' });
    expect(toast.success).toHaveBeenCalledWith('forgotPasswordSuccess');
    expect(result.current.tab).toBe('login');
  });

  it('shows the same success toast even if the request fails (anti-enumeration)', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(networkError);
    vi.mocked(useForgotPasswordMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleForgotPassword({ email: 'a@b.com' });
    });

    expect(toast.success).toHaveBeenCalledWith('forgotPasswordSuccess');
    expect(toast.error).not.toHaveBeenCalled();
  });
});
