'use client';

import { useTranslations } from 'next-intl';
import { AuthModalButton } from '@/features/auth-login';
import { LanguageSwitcher } from '@/features/language-switch';
import { ThemeToggle } from '@/features/theme-switch';
import { Button } from '@/shared/ui/button';
import { NavLinks } from './NavLinks';

interface Props {
  isAuthenticated: boolean;
  onLogout: () => void;
}

export function DesktopNav({ isAuthenticated, onLogout }: Props) {
  const t = useTranslations('nav');

  return (
    <nav className="hidden items-center gap-2 md:flex">
      {isAuthenticated ? (
        <NavLinks />
      ) : (
        <>
          <AuthModalButton defaultTab="login" variant="ghost">
            {t('login')}
          </AuthModalButton>
          <AuthModalButton defaultTab="register">{t('register')}</AuthModalButton>
        </>
      )}
      <LanguageSwitcher />
      <ThemeToggle />
      {isAuthenticated && (
        <Button variant="outline" onClick={onLogout}>
          {t('logout')}
        </Button>
      )}
    </nav>
  );
}
