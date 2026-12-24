import { z } from 'zod';
import type { Translator } from '@/shared/i18n/translator';
import {
  emptyAsZeroNumberField,
  nonNegativeNumberField,
  positiveNumberField,
} from '@/shared/lib/validation';

export function createSummaryEntrySchema(tv: Translator) {
  return z
    .object({
      totalValue: nonNegativeNumberField(tv),
      hoursWorked: positiveNumberField(tv),
      nightHours: nonNegativeNumberField(tv),
      managerialHours: emptyAsZeroNumberField(tv),
    })
    .refine((summary) => summary.nightHours <= summary.hoursWorked, {
      message: tv('nightExceedsHours'),
      path: ['nightHours'],
    })
    .refine((summary) => summary.managerialHours <= summary.hoursWorked, {
      message: tv('managerialExceedsHours'),
      path: ['managerialHours'],
    });
}

type SummaryEntrySchema = ReturnType<typeof createSummaryEntrySchema>;
export type SummaryEntryFormInput = z.input<SummaryEntrySchema>;
export type SummaryEntryFormOutput = z.output<SummaryEntrySchema>;
