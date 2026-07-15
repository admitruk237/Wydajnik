'use client';

import { useEffect } from 'react';
import { getPostAuthRedirect } from '@/features/auth-login';
import { useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { Hero } from './Hero';
import { ProblemSection } from './ProblemSection';
import { HowItWorks } from './HowItWorks';

export function LandingPage() {
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace(getPostAuthRedirect(user));
    }
  }, [loading, user, router]);

  return (
    <div className="flex flex-col">
      <Hero />
      <ProblemSection />
      <HowItWorks />
    </div>
  );
}
