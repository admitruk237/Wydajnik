'use client';

import { useTranslations } from 'next-intl';
import { AuthModalButton } from '@/features/auth-login';

interface Step {
  titleKey: string;
  descriptionKey: string;
}

const STEPS: Step[] = [
  { titleKey: 'stepOneTitle', descriptionKey: 'stepOneDescription' },
  { titleKey: 'stepTwoTitle', descriptionKey: 'stepTwoDescription' },
  { titleKey: 'stepThreeTitle', descriptionKey: 'stepThreeDescription' },
];

export function HowItWorks() {
  const t = useTranslations('landing');

  return (
    <section className="py-8 sm:py-12">
      <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
        {t('howItWorksTitle')}
      </h2>

      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        {STEPS.map(({ titleKey, descriptionKey }, index) => (
          <div key={titleKey} className="text-center sm:text-left">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-qf-primary/10 font-bold text-qf-primary sm:mx-0">
              {index + 1}
            </div>
            <p className="mt-3 font-semibold">{t(titleKey)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t(descriptionKey)}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-col items-center gap-3">
        <p className="text-lg font-medium">{t('finalCtaTitle')}</p>
        <AuthModalButton defaultTab="register" size="lg">
          {t('heroCta')}
        </AuthModalButton>
      </div>
    </section>
  );
}
