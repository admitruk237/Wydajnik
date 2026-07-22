import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useRouter } from '@/i18n/navigation';
import { createResetPasswordSchema, type ResetPasswordFormOutput } from './schema';
import { useResetPasswordMutation } from './useResetPasswordMutation';

interface Props {
  uid: string;
  token: string;
}

export function useResetPasswordForm({ uid, token }: Props) {
  const t = useTranslations('auth');
  const tv = useTranslations('validation');
  const router = useRouter();
  const resetPasswordMutation = useResetPasswordMutation();

  const form = useForm({
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
    resolver: zodResolver(createResetPasswordSchema(tv)),
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });

  async function onValid(data: ResetPasswordFormOutput) {
    try {
      await resetPasswordMutation.mutateAsync({ uid, token, newPassword: data.password });
      toast.success(t('resetPasswordSuccess'));
      router.replace('/');
    } catch {
      toast.error(t('resetPasswordError'));
    }
  }

  return { form, onValid };
}
