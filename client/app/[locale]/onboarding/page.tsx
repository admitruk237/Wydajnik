'use client';

import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { OnboardingWizard } from '@/features/onboarding';
import { useAuthStore } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

export default function OnboardingPage() {
  const { user, loading } = useAuthStore(
    useShallow((s) => ({ user: s.user, loading: s.loading })),
  );
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (user.onboardingCompleted) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  if (loading || !user || user.onboardingCompleted) {
    return null;
  }

  return <OnboardingWizard />;
}
