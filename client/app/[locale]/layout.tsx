import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { Providers } from '../providers';
import { Header } from '@/widgets/header';
import { Footer } from '@/widgets/footer';
import { BackgroundLayout } from '@/shared/ui/background-layout';
import { Toaster } from '@/shared/ui/sonner';
import { PwaRuntime } from '@/features/install-app';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <Providers
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <BackgroundLayout />
        <Header />
        <main className="max-w-360 mx-auto px-4 pt-20 pb-4 min-h-[calc(100vh-8rem)] md:px-6 md:pt-24 md:pb-8">{children}</main>
        <Footer />
        <Toaster />
        <PwaRuntime />
      </Providers>
    </NextIntlClientProvider>
  );
}
