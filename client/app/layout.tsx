import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Onest, Unbounded } from 'next/font/google';
import { APP_NAME, BROWSER_THEME_COLORS } from '@/shared/config/brand';
import './globals.css';

const onest = Onest({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  variable: '--font-onest',
  display: 'swap',
});

const unbounded = Unbounded({
  subsets: ['latin'],
  variable: '--font-unbounded',
  display: 'swap',
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: 'Warehouse productivity & salary calculator',
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: BROWSER_THEME_COLORS.LIGHT },
    { media: '(prefers-color-scheme: dark)', color: BROWSER_THEME_COLORS.DARK },
  ],
  width: 'device-width',
  initialScale: 1,
};

interface Props {
  children: ReactNode;
}

export default function RootLayout({ children }: Props) {
  return (
    <html lang="uk" className={`${onest.variable} ${unbounded.variable}`} suppressHydrationWarning>
      <body className="workspace-root">{children}</body>
    </html>
  );
}
