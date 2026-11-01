import { useEffect, useState, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getMe, meQueryKey } from '@/entities/user';
import { getPostAuthRedirect } from '@/features/auth-login';
import { useRouter } from '@/i18n/navigation';
import { AUTH_ERROR_QUERY_PARAM } from './constants';

interface UseAuthCallbackResult {
  error: boolean;
}

function hasAuthErrorQueryParam(): boolean {
  return new URLSearchParams(window.location.search).has(AUTH_ERROR_QUERY_PARAM);
}

function subscribeNever(): () => void {
  return () => {};
}

export function useAuthCallback(): UseAuthCallbackResult {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [fetchFailed, setFetchFailed] = useState<boolean>(false);
  const urlHasError = useSyncExternalStore(subscribeNever, hasAuthErrorQueryParam, () => false);

  useEffect(() => {
    let cancelled = false;

    if (hasAuthErrorQueryParam()) return;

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
        if (!cancelled) setFetchFailed(true);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { error: urlHasError || fetchFailed };
}
