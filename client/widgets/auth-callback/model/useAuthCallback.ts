import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getMe, meQueryKey } from '@/entities/user';
import { getPostAuthRedirect } from '@/features/auth-login';
import { useRouter } from '@/i18n/navigation';

interface UseAuthCallbackResult {
  error: boolean;
}

export function useAuthCallback(): UseAuthCallbackResult {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // staleTime: 0 overrides the app-wide staleTime: Infinity default —
        // useLogoutMutation caches `null` here on logout, which would
        // otherwise be served as "fresh" forever and crash the redirect below.
        const me = await queryClient.fetchQuery({
          queryKey: meQueryKey,
          queryFn: getMe,
          staleTime: 0,
        });
        if (cancelled) return;
        router.replace(getPostAuthRedirect(me));
      } catch {
        if (!cancelled) setError(true);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { error };
}
