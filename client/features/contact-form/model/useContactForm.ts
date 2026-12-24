import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createContactSchema, type ContactFormInput, type ContactFormOutput } from './schema';
import { useSendContactMutation } from './useSendContactMutation';

interface UseContactFormResult {
  form: UseFormReturn<ContactFormInput, unknown, ContactFormOutput>;
  onValid: (data: ContactFormOutput) => Promise<void>;
}

export function useContactForm(): UseContactFormResult {
  const t = useTranslations('legal');
  const tv = useTranslations('validation');
  const sendContactMutation = useSendContactMutation();
  const schema = useMemo(() => createContactSchema(tv), [tv]);
  const form = useForm<ContactFormInput, unknown, ContactFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', message: '' },
  });

  async function onValid(data: ContactFormOutput) {
    try {
      await sendContactMutation.mutateAsync(data);
      toast.success(t('sendSuccess'));
      form.reset();
    } catch {
      toast.error(t('sendError'));
    }
  }

  return { form, onValid };
}
