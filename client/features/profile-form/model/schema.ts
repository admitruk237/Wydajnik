import { z } from 'zod';
import type { useTranslations } from 'next-intl';
import { requiredNumber } from '@/shared/lib/validation';

type Translator = ReturnType<typeof useTranslations>;

export function createCustomBonusSchema(tv: Translator) {
  return z.object({
    name: z.string().trim().min(1, tv('required')),
    amount: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
      z.number().positive(tv('positive')),
    ),
  });
}

export type CustomBonusSchema = ReturnType<typeof createCustomBonusSchema>;
export type CustomBonusFormInput = z.input<CustomBonusSchema>;
export type CustomBonusFormOutput = z.output<CustomBonusSchema>;
