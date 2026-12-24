'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';

const FOOTER_LINK_CLASS =
  'rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function Footer() {
  const t = useTranslations('legal');
  const tCommon = useTranslations('common');

  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto flex max-w-360 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4 text-xs text-muted-foreground sm:px-6 sm:text-sm">
        <span className="font-display font-bold text-foreground">{tCommon('appName')}</span>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/privacy" className={FOOTER_LINK_CLASS}>
            {t('privacyTitle')}
          </Link>
          <Link href="/terms" className={FOOTER_LINK_CLASS}>
            {t('termsTitle')}
          </Link>
          <Link href="/contact" className={FOOTER_LINK_CLASS}>
            {t('contactTitle')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
