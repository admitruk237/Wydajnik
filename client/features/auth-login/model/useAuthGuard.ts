import { useEffect } from 'react';
import { useMeQuery, type CurrentUser } from '@/entities/user';
import { useRouter } from '@/shared/i18n/navigation';
import { getPostAuthRedirect } from './getPostAuthRedirect';

type AuthGuardMode = 'guest' | 'onboarded' | 'notOnboarded';

interface UseAuthGuardResult {
  user: CurrentUser | null | undefined;
  isReady: boolean;
}

export function useAuthGuard(mode: AuthGuardMode): UseAuthGuardResult {
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (mode === 'guest') {
      if (user) router.replace(getPostAuthRedirect(user));
      return;
    }

    if (!user) {
      router.replace('/');
      return;
    }

    if (mode === 'onboarded' && !user.onboardingCompleted) {
      router.replace('/onboarding');
    } else if (mode === 'notOnboarded' && user.onboardingCompleted) {
      router.replace('/dashboard');
    }
  }, [loading, user, mode, router]);

  const isReady =
    !loading &&
    (mode === 'guest'
      ? !user
      : !!user && (mode === 'onboarded' ? user.onboardingCompleted : !user.onboardingCompleted));

  return { user, isReady };
}
