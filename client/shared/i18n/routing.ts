import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['uk', 'pl', 'en', 'ro'],
  defaultLocale: 'uk',
  localeDetection: false,
});

export type AppLocale = (typeof routing.locales)[number];

export function isAppLocale(value: string | undefined): value is AppLocale {
  return routing.locales.some((locale) => locale === value);
}
