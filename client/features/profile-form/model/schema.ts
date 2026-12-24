import { z } from 'zod';
import type { Translator } from '@/shared/i18n/translator';
import { positiveNumberField } from '@/shared/lib/validation';

export function createCustomBonusSchema(tv: Translator) {
  return z.object({
    name: z.string().trim().min(1, tv('required')),
    amount: positiveNumberField(tv),
  });
}

type CustomBonusSchema = ReturnType<typeof createCustomBonusSchema>;
export type CustomBonusFormInput = z.input<CustomBonusSchema>;
export type CustomBonusFormOutput = z.output<CustomBonusSchema>;
