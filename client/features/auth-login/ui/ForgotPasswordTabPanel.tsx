'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { TabsContent } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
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
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input type="email" placeholder={t('emailPlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            variant="default"
            size="lg"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {t('forgotPasswordButton')}
          </Button>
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
