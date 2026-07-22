import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { createContactSchema, type ContactFormOutput } from './schema';
import { useSendContactMutation } from './useSendContactMutation';

export function useContactForm() {
  const t = useTranslations('legal');
  const tv = useTranslations('validation');
  const sendContactMutation = useSendContactMutation();

  const form = useForm({
    defaultValues: {
      name: '',
      email: '',
      message: '',
    },
    resolver: zodResolver(createContactSchema(tv)),
    mode: 'onBlur',
    reValidateMode: 'onBlur',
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
