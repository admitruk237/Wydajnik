'use client';

import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <NextThemesProvider {...themeProps}>
        <AuthBootstrap />
        {children}
      </NextThemesProvider>
    </QueryClientProvider>
  );
}
