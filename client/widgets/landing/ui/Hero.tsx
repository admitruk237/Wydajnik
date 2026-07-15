'use client';

import { useTranslations } from 'next-intl';
import { AuthModalButton } from '@/features/auth-login';
import { DashboardPreview } from './DashboardPreview';

export function Hero() {
  const t = useTranslations('landing');

  return (
    <section className="grid items-center gap-10 py-8 lg:grid-cols-2 lg:gap-6 lg:py-16">
      <div className="text-center lg:text-left">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
          {t.rich('heroHeadline', {
            highlight: (chunks) => (
              <span className="bg-linear-to-r from-qf-primary to-qf-secondary bg-clip-text text-transparent">
                {chunks}
              </span>
            ),
          })}
        </h1>
        <p className="mt-4 text-base text-muted-foreground sm:text-lg">{t('heroSubtitle')}</p>
        <div className="mt-6 flex justify-center lg:justify-start">
          <AuthModalButton defaultTab="register" size="lg">
            {t('heroCta')}
          </AuthModalButton>
        </div>
      </div>

      <DashboardPreview />
    </section>
  );
}
