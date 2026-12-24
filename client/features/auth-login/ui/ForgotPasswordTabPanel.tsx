'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Form } from '@/shared/ui/form';
import { FormSubmitButton } from '@/shared/ui/form-submit-button';
import { TabsContent } from '@/shared/ui/tabs';
import { TextField } from '@/shared/ui/text-field';
import type { ForgotPasswordFormInput, ForgotPasswordFormOutput } from '../model/schema';

interface Props {
  form: UseFormReturn<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>;
  onSubmit: (data: ForgotPasswordFormOutput) => void;
  onBackToLoginClick: () => void;
}

export function ForgotPasswordTabPanel({ form, onSubmit, onBackToLoginClick }: Props) {
  const t = useTranslations('landing');

  return (
    <TabsContent value="forgot-password" className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <TextField
            control={form.control}
            name="email"
            kind="email"
            label={t('email')}
            placeholder={t('emailPlaceholder')}
          />
          <FormSubmitButton>{t('forgotPasswordButton')}</FormSubmitButton>
        </form>
      </Form>
      <button
        type="button"
        onClick={onBackToLoginClick}
        className="w-full text-center text-sm text-muted-foreground hover:text-foreground hover:underline"
      >
        {t('backToLogin')}
      </button>
    </TabsContent>
  );
}
