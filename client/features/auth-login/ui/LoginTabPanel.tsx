'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Form } from '@/shared/ui/form';
import { FormSubmitButton } from '@/shared/ui/form-submit-button';
import { TabsContent } from '@/shared/ui/tabs';
import { TextField } from '@/shared/ui/text-field';
import type { LoginFormInput, LoginFormOutput } from '../model/schema';
import { OAuthButtons } from './OAuthButtons';

interface Props {
  form: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  onSubmit: (data: LoginFormOutput) => void;
  onForgotPasswordClick: () => void;
}

export function LoginTabPanel({ form, onSubmit, onForgotPasswordClick }: Props) {
  const t = useTranslations('landing');

  return (
    <TabsContent value="login" className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <TextField
            control={form.control}
            name="email"
            kind="email"
            label={t('email')}
            placeholder={t('emailPlaceholder')}
          />
          <TextField
            control={form.control}
            name="password"
            kind="password"
            label={t('password')}
            labelAction={
              <button
                type="button"
                onClick={onForgotPasswordClick}
                className="text-sm text-muted-foreground hover:text-foreground hover:underline"
              >
                {t('forgotPasswordLink')}
              </button>
            }
          />
          <FormSubmitButton>{t('loginButton')}</FormSubmitButton>
        </form>
      </Form>
      <OAuthButtons />
    </TabsContent>
  );
}
