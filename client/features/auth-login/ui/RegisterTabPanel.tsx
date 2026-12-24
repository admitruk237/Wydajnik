'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Form } from '@/shared/ui/form';
import { FormSubmitButton } from '@/shared/ui/form-submit-button';
import { TabsContent } from '@/shared/ui/tabs';
import { TextField } from '@/shared/ui/text-field';
import type { RegisterFormInput, RegisterFormOutput } from '../model/schema';
import { OAuthButtons } from './OAuthButtons';

interface Props {
  form: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>;
  onSubmit: (data: RegisterFormOutput) => void;
}

export function RegisterTabPanel({ form, onSubmit }: Props) {
  const t = useTranslations('landing');

  return (
    <TabsContent value="register" className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <TextField
            control={form.control}
            name="email"
            kind="email"
            label={t('email')}
            placeholder={t('emailPlaceholder')}
          />
          <TextField control={form.control} name="password" kind="password" label={t('password')} />
          <TextField control={form.control} name="displayName" label={t('displayName')} />
          <FormSubmitButton>{t('registerButton')}</FormSubmitButton>
        </form>
      </Form>
      <OAuthButtons />
    </TabsContent>
  );
}
