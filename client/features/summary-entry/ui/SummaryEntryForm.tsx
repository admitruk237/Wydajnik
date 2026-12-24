'use client';

import { useTranslations } from 'next-intl';
import type { ProductivityMeasure } from '@/entities/settings';
import { Button } from '@/shared/ui/button';
import { Form } from '@/shared/ui/form';
import { NumberField } from '@/shared/ui/number-field';
import { useSummaryEntryForm } from '../model/useSummaryEntryForm';

interface Props {
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

export function SummaryEntryForm({ productivityMeasure, onSaved }: Props) {
  const t = useTranslations('summaryEntry');
  const tLog = useTranslations('log');
  const { form, onValid } = useSummaryEntryForm(onSaved);

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <p className="text-sm text-muted-foreground">{t('description')}</p>
        <NumberField
          control={form.control}
          name="totalValue"
          label={
            productivityMeasure === 'packages'
              ? tLog('totalValuePackages')
              : tLog('totalValuePoints')
          }
          step="any"
        />
        <NumberField
          control={form.control}
          name="hoursWorked"
          label={t('hoursWorkedLabel')}
          step="any"
        />
        <NumberField
          control={form.control}
          name="nightHours"
          label={t('nightHoursLabel')}
          step="any"
        />
        <NumberField
          control={form.control}
          name="managerialHours"
          label={tLog('managerialHours')}
          hint={tLog('managerialHoursHint')}
          step="any"
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('saveButton')}
        </Button>
      </form>
    </Form>
  );
}
