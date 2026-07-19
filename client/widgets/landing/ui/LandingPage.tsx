'use client';

import { useAuthGuard } from '@/features/auth-login';
import { Hero } from './Hero';
import { ProblemSection } from './ProblemSection';
import { HowItWorks } from './HowItWorks';

export function LandingPage() {
  useAuthGuard('guest');

  return (
    <div className="flex flex-col">
      <Hero />
      <ProblemSection />
      <HowItWorks />
    </div>
  );
}
