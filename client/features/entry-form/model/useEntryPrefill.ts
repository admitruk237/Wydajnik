import { useEffect, useRef } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { MonthResponse } from '@/entities/entry';
import type { ScheduleDay } from '@/entities/schedule';
import {
  EMPTY_SHIFT_TIMES,
  resolveDefaultShiftTimes,
  shouldReplaceShiftTime,
  type ShiftTimes,
} from './defaultShiftTimes';
import type { EntryFormInput, EntryFormOutput } from './schema';

const SHIFT_TIME_FIELDS = ['startTime', 'endTime'] as const;

interface PrefillSource {
  date: string;
  monthData: MonthResponse;
}

interface UseEntryPrefillParams {
  form: UseFormReturn<EntryFormInput, unknown, EntryFormOutput>;
  date: string;
  monthData: MonthResponse | undefined;
  scheduleDays: ScheduleDay[] | undefined;
}

export function useEntryPrefill({
  form,
  date,
  monthData,
  scheduleDays,
}: UseEntryPrefillParams): void {
  const lastSource = useRef<PrefillSource | null>(null);
  const lastAutoFilledTimes = useRef<ShiftTimes>(EMPTY_SHIFT_TIMES);
  const lastSavedManagerialHours = useRef('');

  useEffect(() => {
    if (!monthData) return;
    const isSameSource =
      lastSource.current?.date === date && lastSource.current.monthData === monthData;
    lastSource.current = { date, monthData };

    const savedEntry = monthData.days.find((day) => day.date === date);
    if (savedEntry) {
      if (isSameSource) return;
      const managerialHours = savedEntry.managerialHours ? String(savedEntry.managerialHours) : '';
      form.reset({
        totalValue: String(savedEntry.totalValue),
        startTime: savedEntry.startTime ?? '',
        endTime: savedEntry.endTime ?? '',
        managerialHours,
      });
      lastSavedManagerialHours.current = managerialHours;
      lastAutoFilledTimes.current = EMPTY_SHIFT_TIMES;
      return;
    }

    if (form.getValues('managerialHours') === lastSavedManagerialHours.current) {
      form.setValue('managerialHours', '');
    }
    lastSavedManagerialHours.current = '';

    const defaultTimes = resolveDefaultShiftTimes({
      date,
      scheduleDays,
      entryDays: monthData.days,
    });
    for (const field of SHIFT_TIME_FIELDS) {
      if (shouldReplaceShiftTime(form.getValues(field), lastAutoFilledTimes.current[field])) {
        form.setValue(field, defaultTimes[field]);
      }
    }
    lastAutoFilledTimes.current = defaultTimes;
  }, [form, date, monthData, scheduleDays]);
}
