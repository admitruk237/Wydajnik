import { enUS, pl, ro, uk } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import type { AppLocale } from '@/shared/i18n/routing';

export const DATE_PICKER_LOCALES: Record<AppLocale, Locale> = {
  uk,
  pl,
  en: enUS,
  ro,
};
