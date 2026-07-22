'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { PasswordInput } from '@/shared/ui/password-input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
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
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('newPassword')}</FormLabel>
                  <FormControl>
                    <PasswordInput {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('confirmPassword')}</FormLabel>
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
              {t('resetPasswordButton')}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
