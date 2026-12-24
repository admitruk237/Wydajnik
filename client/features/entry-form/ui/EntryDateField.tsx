'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { toDateStr } from '@/shared/lib/format';
import { DatePickerField } from '@/shared/ui/date-picker-field';

interface Props {
  date: string;
  onDateChange: (date: string) => void;
}

function isFutureDate(day: Date): boolean {
  return toDateStr(day) > toDateStr(new Date());
}

export function EntryDateField({ date, onDateChange }: Props) {
  const t = useTranslations('log');
  const [isOpen, setIsOpen] = useState(false);
  const [today] = useState(() => new Date());

  function handleSelect(selected: Date) {
    onDateChange(toDateStr(selected));
    setIsOpen(false);
  }

  return (
    <DatePickerField
      id="entry-date"
      label={t('date')}
      value={date}
      open={isOpen}
      onOpenChange={setIsOpen}
      onSelect={handleSelect}
      disabled={isFutureDate}
      onDisabledSelect={() => toast.error(t('futureDateError'))}
      maxDate={today}
    />
  );
}
