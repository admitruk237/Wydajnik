import { z } from 'zod';
import type { useTranslations } from 'next-intl';

type Translator = ReturnType<typeof useTranslations>;

export function createLoginSchema(tv: Translator) {
  return z.object({
    email: z.string().email(tv('email')),
    password: z.string().min(1, tv('required')),
  });
}

export type LoginSchema = ReturnType<typeof createLoginSchema>;
export type LoginFormInput = z.input<LoginSchema>;
export type LoginFormOutput = z.output<LoginSchema>;

export function createRegisterSchema(tv: Translator) {
  return z.object({
    email: z.string().email(tv('email')),
    password: z.string().min(8, tv('passwordMin')),
    displayName: z.string().optional(),
  });
}

export type RegisterSchema = ReturnType<typeof createRegisterSchema>;
export type RegisterFormInput = z.input<RegisterSchema>;
export type RegisterFormOutput = z.output<RegisterSchema>;
