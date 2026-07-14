'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useShallow } from 'zustand/react/shallow';
import { ProfileForm } from '@/features/profile-form';
import { useAuthStore } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

export default function ProfilePage() {
  const t = useTranslations('profile');
  const { user, loading: authLoading } = useAuthStore(
    useShallow((s) => ({ user: s.user, loading: s.loading })),
  );
  const router = useRouter();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (!user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [authLoading, user, router]);

  if (authLoading || !user || !user.onboardingCompleted) {
    return null;
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <ProfileForm user={user} />
    </div>
  );
}
