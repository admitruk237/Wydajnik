'use client';

import { useState } from 'react';
import { Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SignInTab } from '@/features/auth-login';
import { InstallAppButton } from '@/features/install-app';
import { LanguageSwitcher } from '@/features/language-switch';
import { ThemeToggle } from '@/features/theme-switch';
import { Button } from '@/shared/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/ui/sheet';
import { NavLinks } from './NavLinks';

interface Props {
  isAuthenticated: boolean;
  onLogout: () => void;
  onAuthRequest: (tab: SignInTab) => void;
}

export function MobileNav({ isAuthenticated, onLogout, onAuthRequest }: Props) {
  const t = useTranslations('nav');
  const [isOpen, setIsOpen] = useState(false);

  function closeAndRun(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <div className="flex items-center gap-2 md:hidden">
      <LanguageSwitcher />
      <ThemeToggle />
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" aria-label={t('menu')}>
            <Menu className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right">
          <SheetTitle className="sr-only">{t('menu')}</SheetTitle>
          <nav className="mt-8 flex flex-col gap-2">
            {isAuthenticated ? (
              <NavLinks className="justify-start" onNavigate={() => setIsOpen(false)} />
            ) : (
              <>
                <Button
                  variant="ghost"
                  className="justify-start"
                  onClick={() => closeAndRun(() => onAuthRequest('login'))}
                >
                  {t('login')}
                </Button>
                <Button onClick={() => closeAndRun(() => onAuthRequest('register'))}>
                  {t('register')}
                </Button>
              </>
            )}
            <InstallAppButton variant="secondary" onClick={() => setIsOpen(false)} />
            {isAuthenticated && (
              <Button variant="outline" onClick={() => closeAndRun(onLogout)}>
                {t('logout')}
              </Button>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
