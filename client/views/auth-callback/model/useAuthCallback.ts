import { useEffect, useState } from 'react';
import { getPostAuthRedirect, useFetchCurrentUser } from '@/features/auth-login';
import { useClientValue } from '@/shared/hooks/useClientValue';
import { useRouter } from '@/shared/i18n/navigation';
import { AUTH_ERROR_QUERY_PARAM } from './constants';

interface UseAuthCallbackResult {
  error: boolean;
}

function hasAuthErrorQueryParam(): boolean {
  return new URLSearchParams(window.location.search).has(AUTH_ERROR_QUERY_PARAM);
}

export function useAuthCallback(): UseAuthCallbackResult {
  const router = useRouter();
  const fetchCurrentUser = useFetchCurrentUser();
  const [fetchFailed, setFetchFailed] = useState(false);
  const urlHasError = useClientValue(hasAuthErrorQueryParam, false);

  useEffect(() => {
    if (hasAuthErrorQueryParam()) return;
    let isCancelled = false;

    fetchCurrentUser()
      .then((user) => {
        if (!isCancelled) router.replace(getPostAuthRedirect(user));
      })
      .catch(() => {
        if (!isCancelled) setFetchFailed(true);
      });

    return () => {
      isCancelled = true;
    };
  }, [fetchCurrentUser, router]);

  return { error: urlHasError || fetchFailed };
}
