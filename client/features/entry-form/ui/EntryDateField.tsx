'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { Calendar } from '@/shared/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { dateStrToTs, formatFullDate } from '@/shared/lib/format';
import type { AppLocale } from '@/i18n/routing';
import { DATE_PICKER_LOCALES } from '../model/constants';

interface Props {
  date: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDateSelect: (selected: Date) => void;
  onDisabledSelect: () => void;
}

function isFutureDate(day: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return day.getTime() > today.getTime();
}

export function EntryDateField({ date, open, onOpenChange, onDateSelect, onDisabledSelect }: Props) {
  const t = useTranslations('log');
  const locale = useLocale();

  return (
    <div className="space-y-1">
      <Label htmlFor="date">{t('date')}</Label>
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            id="date"
            type="button"
            variant="outline"
            className="w-full justify-start text-left font-normal"
          >
            <CalendarIcon className="h-4 w-4" />
            {formatFullDate(date, locale)}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            selected={new Date(dateStrToTs(date))}
            onSelect={onDateSelect}
            locale={DATE_PICKER_LOCALES[locale as AppLocale]}
            disabled={isFutureDate}
            onDisabledSelect={onDisabledSelect}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
