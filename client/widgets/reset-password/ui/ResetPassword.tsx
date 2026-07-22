'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ResetPasswordForm } from '@/features/auth-login';

export function ResetPassword() {
  const t = useTranslations('auth');
  const searchParams = useSearchParams();
  const uid = searchParams.get('uid');
  const token = searchParams.get('token');

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('resetPasswordTitle')}</h1>
      {uid && token ? (
        <>
          <p className="text-muted-foreground">{t('resetPasswordSubtitle')}</p>
          <ResetPasswordForm uid={uid} token={token} />
        </>
      ) : (
        <p className="text-destructive">{t('invalidResetLink')}</p>
      )}
    </div>
  );
}
