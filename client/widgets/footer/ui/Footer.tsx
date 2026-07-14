'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export function Footer() {
  const t = useTranslations('legal');
  const tCommon = useTranslations('common');

  return (
    <footer className="border-t border-qf-border mt-auto">
      <div className="max-w-360 mx-auto px-6 h-16 flex items-center justify-between gap-4 text-sm text-qf-text-muted">
        <span>{tCommon('appName')}</span>
        <nav className="flex items-center gap-4">
          <Link href="/privacy" className="hover:underline">
            {t('privacyTitle')}
          </Link>
          <Link href="/terms" className="hover:underline">
            {t('termsTitle')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
