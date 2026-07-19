import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['uk', 'pl', 'en', 'ro'],
  defaultLocale: 'uk',
  // Without this, next-intl auto-picks a locale from the browser's
  // Accept-Language header, so visitors with an English browser saw English
  // regardless of defaultLocale. The app already has its own language
  // switcher, so a fixed default for first-time visits is clearer. A user's
  // explicit choice is persisted via the NEXT_LOCALE cookie in middleware.ts.
  localeDetection: false,
});

export type AppLocale = (typeof routing.locales)[number];
