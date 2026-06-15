import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['uk', 'pl', 'en', 'ro'],
  defaultLocale: 'uk',
});

export type AppLocale = (typeof routing.locales)[number];
