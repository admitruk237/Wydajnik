'use client';

import { useLocale, useTranslations } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import type { AppLocale } from '@/i18n/routing';

const LOCALE_LABELS: Record<AppLocale, string> = {
  uk: 'Українська',
  pl: 'Polski',
  en: 'English',
  ro: 'Română',
};

export function LanguageSwitcher() {
  const locale = useLocale();
  const tCommon = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Select
      value={locale}
      onValueChange={(next) => {
        router.replace(pathname, { locale: next });
      }}
    >
      <SelectTrigger className="w-auto gap-1.5 sm:w-[140px]" aria-label={tCommon('language')}>
        <SelectValue>
          <span className="uppercase sm:hidden">{locale}</span>
          <span className="hidden sm:inline">{LOCALE_LABELS[locale as AppLocale]}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {routing.locales.map((loc) => (
          <SelectItem key={loc} value={loc}>
            {LOCALE_LABELS[loc]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
