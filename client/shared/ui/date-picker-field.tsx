'use client';

import { CalendarIcon } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Calendar } from '@/shared/ui/calendar';
import { Label } from '@/shared/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { DATE_PICKER_LOCALES } from '@/shared/config/datePickerLocales';
import { dateStrToTs, formatFullDate } from '@/shared/lib/format';
import type { AppLocale } from '@/i18n/routing';

interface Props {
  id: string;
  label: string;
  value: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (date: Date) => void;
  disabled?: (date: Date) => boolean;
  onDisabledSelect?: () => void;
  maxDate?: Date;
}

export function DatePickerField({
  id,
  label,
  value,
  open,
  onOpenChange,
  onSelect,
  disabled,
  onDisabledSelect,
  maxDate,
}: Props) {
  const locale = useLocale();

  return (
    <div className="min-w-0 space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            className="w-full justify-start px-3 text-left font-normal"
          >
            <CalendarIcon aria-hidden />
            <span className="truncate">{formatFullDate(value, locale)}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            selected={new Date(dateStrToTs(value))}
            onSelect={onSelect}
            locale={DATE_PICKER_LOCALES[locale as AppLocale]}
            disabled={disabled}
            onDisabledSelect={onDisabledSelect}
            maxDate={maxDate}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
