import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useRouter } from '@/shared/i18n/navigation';
import {
  createResetPasswordSchema,
  type ResetPasswordFormInput,
  type ResetPasswordFormOutput,
} from './schema';
import { useResetPasswordMutation } from './useResetPasswordMutation';

interface UseResetPasswordFormParams {
  uid: string;
  token: string;
}

interface UseResetPasswordFormResult {
  form: UseFormReturn<ResetPasswordFormInput, unknown, ResetPasswordFormOutput>;
  onValid: (data: ResetPasswordFormOutput) => Promise<void>;
}

export function useResetPasswordForm({
  uid,
  token,
}: UseResetPasswordFormParams): UseResetPasswordFormResult {
  const t = useTranslations('auth');
  const tv = useTranslations('validation');
  const router = useRouter();
  const resetPasswordMutation = useResetPasswordMutation();
  const schema = useMemo(() => createResetPasswordSchema(tv), [tv]);
  const form = useForm<ResetPasswordFormInput, unknown, ResetPasswordFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  async function onValid({ password }: ResetPasswordFormOutput) {
    try {
      await resetPasswordMutation.mutateAsync({ uid, token, newPassword: password });
      toast.success(t('resetPasswordSuccess'));
      router.replace('/');
    } catch {
      toast.error(t('resetPasswordError'));
    }
  }

  return { form, onValid };
}
