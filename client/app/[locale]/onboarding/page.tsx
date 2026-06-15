'use client';

import { useEffect } from 'react';
import { OnboardingWizard } from '@/components/onboarding-wizard';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';

export default function OnboardingPage() {
  const { user, loading } = useAuth();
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
