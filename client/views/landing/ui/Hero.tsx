'use client';

import { useTranslations } from 'next-intl';
import { AuthModalButton } from '@/features/auth-login';
import { InstallAppButton } from '@/features/install-app';
import { HowToVideo } from './HowToVideo';

export function Hero() {
  const t = useTranslations('landing');
  const tNav = useTranslations('nav');

  return (
    <section className="grid items-center gap-10 py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-16">
      <div>
        <h1 className="text-[clamp(2rem,7vw,3.75rem)] font-bold leading-[1.05] tracking-tight text-balance">
          {t('heroHeadline')}
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          {t('heroSubtitle')}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <AuthModalButton defaultTab="register" variant="hivis" size="lg">
            {t('heroCta')}
          </AuthModalButton>
          <AuthModalButton defaultTab="login" variant="outline" size="lg">
            {tNav('login')}
          </AuthModalButton>
        </div>
        <div className="mt-3 flex">
          <InstallAppButton variant="secondary" />
        </div>
      </div>

      <HowToVideo />
    </section>
  );
}
