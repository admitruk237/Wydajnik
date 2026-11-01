'use client';

import { useTranslations } from 'next-intl';
import { ProfileForm } from '@/features/profile-form';
import { useAuthGuard } from '@/features/auth-login';
import { InstallAppButton } from '@/features/install-app';

export function Profile() {
  const t = useTranslations('profile');
  const { user, isReady } = useAuthGuard('onboarded');

  if (!isReady || !user) {
    return null;
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <ProfileForm user={user} />
      <div className="flex">
        <InstallAppButton />
      </div>
    </div>
  );
}
