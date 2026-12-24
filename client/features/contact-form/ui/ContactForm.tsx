'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { FormSubmitButton } from '@/shared/ui/form-submit-button';
import { TextField } from '@/shared/ui/text-field';
import { useContactForm } from '../model/useContactForm';

export function ContactForm() {
  const t = useTranslations('legal');
  const { form, onValid } = useContactForm();

  return (
    <Card>
      <CardContent className="space-y-4 pt-4 sm:space-y-6 sm:pt-6">
        <p className="text-center text-muted-foreground">{t('contactDescription')}</p>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onValid)} className="space-y-4">
            <TextField
              control={form.control}
              name="name"
              label={t('name')}
              placeholder={t('namePlaceholder')}
            />
            <TextField
              control={form.control}
              name="email"
              kind="email"
              label={t('email')}
              placeholder={t('emailPlaceholder')}
            />
            <TextField
              control={form.control}
              name="message"
              kind="multiline"
              label={t('message')}
              placeholder={t('messagePlaceholder')}
            />
            <FormSubmitButton>{t('contactButton')}</FormSubmitButton>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
