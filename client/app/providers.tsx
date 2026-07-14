'use client';

import { useEffect } from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';
import { useAuthStore } from '@/entities/user';

// Bootstraps the auth store once on mount: refresh token -> getMe().
// Renders nothing; lives here so app/[locale]/layout.tsx stays a thin
// composition of providers + widgets.
function AuthBootstrap() {
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return null;
}

export function Providers({ children, ...themeProps }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...themeProps}>
      <AuthBootstrap />
      {children}
    </NextThemesProvider>
  );
}
