import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['uk', 'pl', 'en', 'ro'],
  defaultLocale: 'pl',
});

export type AppLocale = (typeof routing.locales)[number];
