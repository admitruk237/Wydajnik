import { z } from 'zod';
import { TIME_PATTERN } from '@/shared/config/time';
import type { Translator } from '@/shared/i18n/translator';
import { getShiftDuration } from '@/shared/lib/shiftDuration';
import { emptyAsZeroNumberField, nonNegativeNumberField } from '@/shared/lib/validation';

export function createEntryFormSchema(tv: Translator) {
  return z
    .object({
      totalValue: nonNegativeNumberField(tv),
      startTime: z.string().regex(TIME_PATTERN, tv('required')),
      endTime: z.string().regex(TIME_PATTERN, tv('required')),
      managerialHours: emptyAsZeroNumberField(tv),
    })
    .refine((entry) => entry.startTime !== entry.endTime, {
      message: tv('minLessThanMax'),
      path: ['endTime'],
    })
    .refine(
      ({ startTime, endTime, managerialHours }) => {
        const shift = getShiftDuration(startTime, endTime);
        return shift === null || managerialHours <= shift.totalHours;
      },
      { message: tv('managerialExceedsHours'), path: ['managerialHours'] }
    );
}

type EntryFormSchema = ReturnType<typeof createEntryFormSchema>;
export type EntryFormInput = z.input<EntryFormSchema>;
export type EntryFormOutput = z.output<EntryFormSchema>;
