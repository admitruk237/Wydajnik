'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useAuth } from '@/lib/auth/auth-context';
import { cn } from '@/lib/utils';

export function Header() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const { user, signOut } = useAuth();
  const pathname = usePathname();

  return (
    <header className="header-base">
      <div className="max-w-360 mx-auto px-6 h-18 flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-bold logo-glow">
          {tCommon('appName')}
        </Link>

        <nav className="flex items-center gap-2">
          {user && (
            <>
              <Button
                asChild
                variant="ghost"
                className={cn(pathname === '/dashboard' && 'bg-accent text-accent-foreground')}
              >
                <Link href="/dashboard">{t('dashboard')}</Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={cn(pathname === '/log' && 'bg-accent text-accent-foreground')}
              >
                <Link href="/log">{t('log')}</Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={cn(pathname === '/profile' && 'bg-accent text-accent-foreground')}
              >
                <Link href="/profile">{t('profile')}</Link>
              </Button>
            </>
          )}
          {!user && (
            <Button asChild variant="ghost">
              <Link href="/">{t('login')}</Link>
            </Button>
          )}
          <LanguageSwitcher />
          <ThemeToggle />
             <Button variant="default" onClick={() => signOut()}>
                {t('logout')}
              </Button>
        </nav>
      </div>
    </header>
  );
}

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
