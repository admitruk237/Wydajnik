import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { isAppLocale } from './routing';

export interface LocaleParams {
  params: Promise<{ locale: string }>;
}

export async function activateLocale(params: LocaleParams['params']): Promise<void> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  setRequestLocale(locale);
}
