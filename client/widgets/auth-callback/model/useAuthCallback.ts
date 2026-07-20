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
        const me = await queryClient.fetchQuery({
          queryKey: meQueryKey,
          queryFn: getMe,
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
