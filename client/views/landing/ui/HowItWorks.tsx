'use client';

import { useTranslations } from 'next-intl';
import { AuthModalButton } from '@/features/auth-login';

const STEPS = [
  { titleKey: 'stepOneTitle', descriptionKey: 'stepOneDescription' },
  { titleKey: 'stepTwoTitle', descriptionKey: 'stepTwoDescription' },
  { titleKey: 'stepThreeTitle', descriptionKey: 'stepThreeDescription' },
];

export function HowItWorks() {
  const t = useTranslations('landing');

  return (
    <section className="py-10 sm:py-14">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('howItWorksTitle')}</h2>

      <div className="mt-6">
        <ol className="grid gap-6 sm:grid-cols-3 sm:gap-8">
          {STEPS.map(({ titleKey, descriptionKey }, index) => (
            <li key={titleKey} className="flex gap-4 sm:flex-col sm:gap-3">
              <span
                aria-hidden
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border-2 border-foreground text-sm font-bold tabular-nums"
              >
                {index + 1}
              </span>
              <div>
                <p className="font-semibold">{t(titleKey)}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t(descriptionKey)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-10 flex flex-col items-start gap-3 border-t pt-8">
        <p className="text-lg font-medium">{t('finalCtaTitle')}</p>
        <AuthModalButton defaultTab="register" variant="hivis" size="lg">
          {t('heroCta')}
        </AuthModalButton>
      </div>
    </section>
  );
}
