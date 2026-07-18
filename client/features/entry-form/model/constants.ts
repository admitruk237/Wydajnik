import { enUS, pl, ro, uk } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import type { AppLocale } from '@/i18n/routing';

export const DATE_PICKER_LOCALES: Record<AppLocale, Locale> = {
  uk,
  pl,
  en: enUS,
  ro,
};

// Above this many points in a single day, ask the user to confirm the value
// before saving — a likely typo (e.g. an extra digit) rather than a real shift.
export const IMPLAUSIBLE_DAILY_POINTS = 3500;
