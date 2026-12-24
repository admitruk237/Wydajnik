import { z } from 'zod';
import type { Translator } from '@/shared/i18n/translator';

const SMALLEST_POSITIVE_AMOUNT = 0.01;

function requiredNumberField(tv: Translator) {
  return z
    .string({ error: tv('required') })
    .min(1, tv('required'))
    .transform(Number)
    .refine((value) => !Number.isNaN(value), { message: tv('number') });
}

export function nonNegativeNumberField(tv: Translator) {
  return requiredNumberField(tv).pipe(z.number().min(0, tv('nonNegative')));
}

export function positiveNumberField(tv: Translator) {
  return requiredNumberField(tv).pipe(z.number().min(SMALLEST_POSITIVE_AMOUNT, tv('positive')));
}

export function emptyAsZeroNumberField(tv: Translator) {
  return z
    .string()
    .transform(Number)
    .refine((value) => !Number.isNaN(value), { message: tv('number') })
    .pipe(z.number().min(0, tv('nonNegative')));
}

export function optionalNumberField(tv: Translator) {
  return z
    .string()
    .transform((value) => (value === '' ? undefined : Number(value)))
    .refine((value) => value === undefined || !Number.isNaN(value), { message: tv('number') });
}
