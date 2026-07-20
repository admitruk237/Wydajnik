'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { getMe, meQueryKey } from '@/entities/user';
import { getPostAuthRedirect } from '@/features/auth-login';
import { useRouter } from '@/i18n/navigation';

export default function AuthCallbackPage() {
  const t = useTranslations('auth');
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

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      {error ? (
        <p className="text-destructive">{t('callbackError')}</p>
      ) : (
        <>
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">{t('callbackProcessing')}</p>
        </>
      )}
    </div>
  );
}
