'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

function AuthCallbackContent() {
  const t = useTranslations('auth');
  const searchParams = useSearchParams();
  const setTokensAndLoadUser = useAuthStore((s) => s.setTokensAndLoadUser);
  const router = useRouter();
  const [error, setError] = useState(false);

  useEffect(() => {
    const access = searchParams.get('access');
    const refresh = searchParams.get('refresh');

    if (!access || !refresh) {
      setError(true);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const me = await setTokensAndLoadUser({
          accessToken: access,
          refreshToken: refresh,
        });
        if (cancelled) return;
        router.replace(me.onboardingCompleted ? '/dashboard' : '/onboarding');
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

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <AuthCallbackContent />
    </Suspense>
  );
}
