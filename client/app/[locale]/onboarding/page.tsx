'use client';

import { OnboardingWizard } from '@/features/onboarding';
import { useAuthGuard } from '@/features/auth-login';

export default function OnboardingPage() {
  const { isReady } = useAuthGuard('notOnboarded');

  if (!isReady) {
    return null;
  }

  return <OnboardingWizard />;
}
