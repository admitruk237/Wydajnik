import { z } from 'zod';
import type { useTranslations } from 'next-intl';

type Translator = ReturnType<typeof useTranslations>;

export function createContactSchema(tv: Translator) {
  return z.object({
    name: z.string().min(1, tv('required')),
    email: z.string().email(tv('email')),
    message: z.string().min(1, tv('required')),
  });
}

export type ContactSchema = ReturnType<typeof createContactSchema>;
export type ContactFormInput = z.input<ContactSchema>;
export type ContactFormOutput = z.output<ContactSchema>;
