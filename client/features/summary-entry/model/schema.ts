import { z } from 'zod';
import type { useTranslations } from 'next-intl';
import { requiredNumber } from '@/shared/lib/validation';

type Translator = ReturnType<typeof useTranslations>;

export function createSummaryEntrySchema(tv: Translator) {
  return z
    .object({
      totalValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      hoursWorked: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0.01, tv('positive')),
      ),
      nightHours: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
    })
    .refine((d) => (d.nightHours as number) <= (d.hoursWorked as number), {
      message: tv('nightExceedsHours'),
      path: ['nightHours'],
    });
}

export type SummaryEntrySchema = ReturnType<typeof createSummaryEntrySchema>;
export type SummaryEntryFormInput = z.input<SummaryEntrySchema>;
export type SummaryEntryFormOutput = z.output<SummaryEntrySchema>;
