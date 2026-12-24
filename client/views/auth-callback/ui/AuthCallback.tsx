'use client';

import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Link } from '@/shared/i18n/navigation';
import { useAuthCallback } from '../model/useAuthCallback';

export function AuthCallback() {
  const t = useTranslations('auth');
  const { error } = useAuthCallback();

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      {error ? (
        <>
          <p className="text-destructive">{t('callbackError')}</p>
          <Button asChild variant="outline">
            <Link href="/">{t('callbackBack')}</Link>
          </Button>
        </>
      ) : (
        <>
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">{t('callbackProcessing')}</p>
        </>
      )}
    </div>
  );
}
