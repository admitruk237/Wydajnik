import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { toast } from 'sonner';
import { useRouter } from '@/shared/i18n/navigation';
import { mockOf } from '@/testing/mockOf';
import { useResetPasswordForm } from './useResetPasswordForm';
import { useResetPasswordMutation } from './useResetPasswordMutation';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/shared/i18n/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('./useResetPasswordMutation', () => ({
  useResetPasswordMutation: vi.fn(),
}));

describe('useResetPasswordForm', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue(mockOf({ replace }));
  });

  it('submits the new password and redirects on success', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useResetPasswordMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useResetPasswordForm({ uid: 'u1', token: 'tok' }));

    await act(async () => {
      await result.current.onValid({ password: 'newpassword1', confirmPassword: 'newpassword1' });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      uid: 'u1',
      token: 'tok',
      newPassword: 'newpassword1',
    });
    expect(toast.success).toHaveBeenCalledWith('resetPasswordSuccess');
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('shows an error toast when the link is invalid or expired', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new Error('Bad Request'));
    vi.mocked(useResetPasswordMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useResetPasswordForm({ uid: 'u1', token: 'tok' }));

    await act(async () => {
      await result.current.onValid({ password: 'newpassword1', confirmPassword: 'newpassword1' });
    });

    expect(toast.error).toHaveBeenCalledWith('resetPasswordError');
    expect(replace).not.toHaveBeenCalled();
  });
});
