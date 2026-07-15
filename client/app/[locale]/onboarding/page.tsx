'use client';

import { useEffect } from 'react';
import { OnboardingWizard } from '@/features/onboarding';
import { useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

export default function OnboardingPage() {
  const { data: user, isPending: loading } = useMeQuery();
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
