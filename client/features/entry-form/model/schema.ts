import { z } from 'zod';
import type { useTranslations } from 'next-intl';
import { requiredNumber } from '@/shared/lib/validation';

type Translator = ReturnType<typeof useTranslations>;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function createEntryFormSchema(tv: Translator) {
  return z
    .object({
      date: z.string().min(1, tv('required')),
      totalValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      startTime: z.string().regex(TIME_PATTERN, tv('required')),
      endTime: z.string().regex(TIME_PATTERN, tv('required')),
    })
    .refine((d) => d.startTime !== d.endTime, {
      message: tv('minLessThanMax'),
      path: ['endTime'],
    });
}

export type EntryFormSchema = ReturnType<typeof createEntryFormSchema>;
export type EntryFormInput = z.input<EntryFormSchema>;
export type EntryFormOutput = z.output<EntryFormSchema>;
