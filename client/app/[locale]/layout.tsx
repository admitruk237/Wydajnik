import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { activateLocale, type LocaleParams } from '@/shared/i18n/activateLocale';
import { routing } from '@/shared/i18n/routing';
import { Providers } from '../providers';
import { Header } from '@/widgets/header';
import { Footer } from '@/widgets/footer';
import { BackgroundLayout } from '@/shared/ui/background-layout';
import { Toaster } from '@/shared/ui/sonner';
import { PwaRuntime } from '@/features/install-app';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface Props extends LocaleParams {
  children: ReactNode;
}

export default async function LocaleLayout({ children, params }: Props) {
  await activateLocale(params);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <Providers attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <BackgroundLayout />
        <Header />
        <main className="max-w-360 mx-auto px-4 pt-20 pb-4 min-h-[calc(100vh-8rem)] md:px-6 md:pt-24 md:pb-8">
          {children}
        </main>
        <Footer />
        <Toaster />
        <PwaRuntime />
      </Providers>
    </NextIntlClientProvider>
  );
}
