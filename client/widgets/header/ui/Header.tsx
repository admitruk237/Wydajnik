'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useLogoutMutation, useMeQuery } from '@/entities/user';
import { AuthDialog, type SignInTab } from '@/features/auth-login';
import { Link } from '@/shared/i18n/navigation';
import { DesktopNav } from './DesktopNav';
import { MobileNav } from './MobileNav';

export function Header() {
  const tCommon = useTranslations('common');
  const { data: user } = useMeQuery();
  const logoutMutation = useLogoutMutation();
  const [mobileAuthTab, setMobileAuthTab] = useState<SignInTab | null>(null);
  const isAuthenticated = Boolean(user);
  const handleLogout = () => logoutMutation.mutate();

  return (
    <header className="header-base">
      <div className="mx-auto flex h-14 max-w-360 items-center justify-between gap-2 px-4 md:h-18 md:gap-4 md:px-6">
        <Link href="/" className="font-display text-base font-bold md:text-lg">
          {tCommon('appName')}
        </Link>
        <DesktopNav isAuthenticated={isAuthenticated} onLogout={handleLogout} />
        <MobileNav
          isAuthenticated={isAuthenticated}
          onLogout={handleLogout}
          onAuthRequest={setMobileAuthTab}
        />
      </div>

      {!isAuthenticated && (
        <AuthDialog
          open={mobileAuthTab !== null}
          defaultTab={mobileAuthTab ?? 'login'}
          onOpenChange={(open) => !open && setMobileAuthTab(null)}
        />
      )}
    </header>
  );
}
