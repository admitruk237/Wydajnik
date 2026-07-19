import { enUS, pl, ro, uk } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import type { AppLocale } from '@/i18n/routing';

export const DATE_PICKER_LOCALES: Record<AppLocale, Locale> = {
  uk,
  pl,
  en: enUS,
  ro,
};

// Format examples shown in the empty time inputs, not translatable copy.
export const START_TIME_PLACEHOLDER = '17:00';
export const END_TIME_PLACEHOLDER = '03:00';
