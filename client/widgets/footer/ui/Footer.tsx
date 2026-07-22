'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export function Footer() {
  const t = useTranslations('legal');
  const tCommon = useTranslations('common');

  return (
    <footer className="border-t border-qf-border mt-auto">
      <div className="max-w-360 mx-auto px-4 h-12 flex items-center justify-between gap-2 text-xs text-qf-text-muted sm:px-6 sm:h-16 sm:gap-4 sm:text-sm">
        <span>{tCommon('appName')}</span>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link href="/privacy" className="hover hover:text-qf-primary transition-colors duration-300">
            {t('privacyTitle')}
          </Link>
          <Link href="/terms" className="hover:text-qf-primary transition-colors duration-300">
            {t('termsTitle')}
          </Link>
             <Link href="/contact" className="hover:text-qf-primary transition-colors duration-300">
            {t('contactTitle')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
