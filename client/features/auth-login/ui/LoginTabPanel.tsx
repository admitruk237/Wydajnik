'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { PasswordInput } from '@/shared/ui/password-input';
import { TabsContent } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { OAuthButtons } from './OAuthButtons';
import type { LoginFormInput, LoginFormOutput } from '../model/schema';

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
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>{t('password')}</FormLabel>
                  <button
                    type="button"
                    onClick={onForgotPasswordClick}
                    className="text-sm text-muted-foreground hover:text-foreground hover:underline"
                  >
                    {t('forgotPasswordLink')}
                  </button>
                </div>
                <FormControl>
                  <PasswordInput {...field} />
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
            {t('loginButton')}
          </Button>
        </form>
      </Form>
      <OAuthButtons />
    </TabsContent>
  );
}
