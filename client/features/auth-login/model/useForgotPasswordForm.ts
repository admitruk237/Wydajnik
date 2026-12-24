import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  createForgotPasswordSchema,
  type ForgotPasswordFormInput,
  type ForgotPasswordFormOutput,
} from './schema';
import { useForgotPasswordMutation } from './useForgotPasswordMutation';

interface UseForgotPasswordFormResult {
  forgotPasswordForm: UseFormReturn<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>;
  handleForgotPassword: (data: ForgotPasswordFormOutput) => Promise<void>;
}

export function useForgotPasswordForm(onSent: () => void): UseForgotPasswordFormResult {
  const t = useTranslations('landing');
  const tv = useTranslations('validation');
  const forgotPasswordMutation = useForgotPasswordMutation();
  const schema = useMemo(() => createForgotPasswordSchema(tv), [tv]);
  const forgotPasswordForm = useForm<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  async function handleForgotPassword({ email }: ForgotPasswordFormOutput) {
    await forgotPasswordMutation.mutateAsync({ email }).catch(() => undefined);
    toast.success(t('forgotPasswordSuccess'));
    forgotPasswordForm.reset();
    onSent();
  }

  return { forgotPasswordForm, handleForgotPassword };
}
