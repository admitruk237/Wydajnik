'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Menu } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/shared/ui/dialog';
import { ThemeToggle } from '@/features/theme-switch';
import { LanguageSwitcher } from '@/features/language-switch';
import { AuthModalButton, LoginRegisterCard } from '@/features/auth-login';
import { useMeQuery, useLogoutMutation } from '@/entities/user';
import { cn } from '@/shared/lib/cn';

export function Header() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tLanding = useTranslations('landing');
  const { data: user } = useMeQuery();
  const logoutMutation = useLogoutMutation();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Rendered OUTSIDE the Sheet (see below) — a Dialog nested inside SheetContent
  // unmounts along with it the instant the Sheet closes, which happened on the
  // very same click that was supposed to open it (dismissed before the user
  // could see it).
  const [mobileAuthTab, setMobileAuthTab] = useState<'login' | 'register' | null>(null);

  function closeMobileNav() {
    setMobileNavOpen(false);
  }

  function handleLogout() {
    logoutMutation.mutate();
  }

  return (
    <header className="header-base">
      <div className="max-w-360 mx-auto px-4 h-14 flex items-center justify-between gap-2 md:px-6 md:h-18 md:gap-4">
        <Link href="/" className="text-base font-bold logo-glow md:text-lg">
          {tCommon('appName')}
        </Link>

        {/* Desktop nav (md and up) */}
        <nav className="hidden md:flex items-center gap-2">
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
                className={cn(pathname === '/profile' && 'bg-accent text-accent-foreground')}
              >
                <Link href="/profile">{t('profile')}</Link>
              </Button>
            </>
          )}
          {!user && (
            <>
              <AuthModalButton defaultTab="login" variant="ghost">
                {t('login')}
              </AuthModalButton>
              <AuthModalButton defaultTab="register">{t('register')}</AuthModalButton>
            </>
          )}
          <LanguageSwitcher />
          <ThemeToggle />
          {user && (
            <Button variant="default" onClick={handleLogout}>
              {t('logout')}
            </Button>
          )}
        </nav>

        {/* Mobile nav (below md): burger opens a Sheet with the same links stacked */}
        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher />
          <ThemeToggle />
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="secondary" size="icon" aria-label={t('menu')}>
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetTitle className="sr-only">{t('menu')}</SheetTitle>
              <nav className="mt-8 flex flex-col gap-2">
                {user && (
                  <>
                    <Button
                      asChild
                      variant="ghost"
                      className={cn(
                        'justify-start',
                        pathname === '/dashboard' && 'bg-accent text-accent-foreground',
                      )}
                      onClick={closeMobileNav}
                    >
                      <Link href="/dashboard">{t('dashboard')}</Link>
                    </Button>
                    <Button
                      asChild
                      variant="ghost"
                      className={cn(
                        'justify-start',
                        pathname === '/profile' && 'bg-accent text-accent-foreground',
                      )}
                      onClick={closeMobileNav}
                    >
                      <Link href="/profile">{t('profile')}</Link>
                    </Button>
                  </>
                )}
                {!user && (
                  <>
                    <Button
                      variant="ghost"
                      className="justify-start"
                      onClick={() => {
                        closeMobileNav();
                        setMobileAuthTab('login');
                      }}
                    >
                      {t('login')}
                    </Button>
                    <Button
                      onClick={() => {
                        closeMobileNav();
                        setMobileAuthTab('register');
                      }}
                    >
                      {t('register')}
                    </Button>
                  </>
                )}
                {user && (
                  <Button
                    variant="default"
                    onClick={() => {
                      closeMobileNav();
                      handleLogout();
                    }}
                  >
                    {t('logout')}
                  </Button>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {!user && (
        <Dialog
          open={mobileAuthTab !== null}
          onOpenChange={(open) => !open && setMobileAuthTab(null)}
        >
          <DialogContent className="max-w-md">
            <DialogHeader className="sr-only">
              <DialogTitle>{tLanding('title')}</DialogTitle>
              <DialogDescription>{tLanding('subtitle')}</DialogDescription>
            </DialogHeader>
            <LoginRegisterCard defaultTab={mobileAuthTab ?? 'login'} />
          </DialogContent>
        </Dialog>
      )}
    </header>
  );
}
