'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { API_URL } from '@/lib/api/client';

export function OAuthButtons() {
  const t = useTranslations('landing');

  return (
    <div className="space-y-2">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">
            {t('orContinueWith')}
          </span>
        </div>
      </div>

      <Button asChild variant="outline" className="w-full">
        <a href={`${API_URL}/auth/google`}>{t('googleButton')}</a>
      </Button>
      <Button asChild variant="outline" className="w-full">
        <a href={`${API_URL}/auth/facebook`}>{t('facebookButton')}</a>
      </Button>
    </div>
  );
}
