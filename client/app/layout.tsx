import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Onest, Unbounded } from 'next/font/google';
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
  title: 'Wydajnik',
  description: 'Warehouse productivity & salary calculator',
  appleWebApp: {
    capable: true,
    title: 'Wydajnik',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e3e5e1' },
    { media: '(prefers-color-scheme: dark)', color: '#1b1e21' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="uk" className={`${onest.variable} ${unbounded.variable}`} suppressHydrationWarning>
      <body className="workspace-root">{children}</body>
    </html>
  );
}
