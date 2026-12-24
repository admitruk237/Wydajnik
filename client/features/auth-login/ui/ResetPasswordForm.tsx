'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { FormSubmitButton } from '@/shared/ui/form-submit-button';
import { TextField } from '@/shared/ui/text-field';
import { useResetPasswordForm } from '../model/useResetPasswordForm';

interface Props {
  uid: string;
  token: string;
}

export function ResetPasswordForm({ uid, token }: Props) {
  const t = useTranslations('auth');
  const { form, onValid } = useResetPasswordForm({ uid, token });

  return (
    <Card>
      <CardContent className="space-y-4 pt-4 sm:space-y-6 sm:pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onValid)} className="space-y-4">
            <TextField
              control={form.control}
              name="password"
              kind="password"
              label={t('newPassword')}
            />
            <TextField
              control={form.control}
              name="confirmPassword"
              kind="password"
              label={t('confirmPassword')}
            />
            <FormSubmitButton>{t('resetPasswordButton')}</FormSubmitButton>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
