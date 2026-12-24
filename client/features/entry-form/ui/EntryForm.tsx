'use client';

import { useTranslations } from 'next-intl';
import type { ProductivityMeasure } from '@/entities/settings';
import { Button } from '@/shared/ui/button';
import { Form } from '@/shared/ui/form';
import { NumberField } from '@/shared/ui/number-field';
import { TimeField } from '@/shared/ui/time-field';
import { END_TIME_PLACEHOLDER, START_TIME_PLACEHOLDER } from '../model/constants';
import { useEntryForm } from '../model/useEntryForm';
import { CounterValueField } from './CounterValueField';
import { EntryDateField } from './EntryDateField';
import { SuspiciousValueDialog } from './SuspiciousValueDialog';

interface Props {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
  onSaved: (savedDate: string) => void;
}

export function EntryForm({ initialDate, productivityMeasure, onSaved }: Props) {
  const t = useTranslations('log');
  const {
    date,
    handleDateChange,
    counterValue,
    handleCounterValueChange,
    form,
    onValid,
    pendingConfirmValue,
    handleCancelSuspiciousValue,
    handleConfirmSuspiciousValue,
  } = useEntryForm(initialDate, onSaved);

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <EntryDateField date={date} onDateChange={handleDateChange} />
        <NumberField
          control={form.control}
          name="totalValue"
          label={
            productivityMeasure === 'packages' ? t('totalValuePackages') : t('totalValuePoints')
          }
          step="any"
        />
        {productivityMeasure === 'points' && (
          <CounterValueField value={counterValue} onValueChange={handleCounterValueChange} />
        )}
        <TimeField
          control={form.control}
          name="startTime"
          label={t('startTime')}
          placeholder={START_TIME_PLACEHOLDER}
        />
        <TimeField
          control={form.control}
          name="endTime"
          label={t('endTime')}
          placeholder={END_TIME_PLACEHOLDER}
        />
        <NumberField
          control={form.control}
          name="managerialHours"
          label={t('managerialHours')}
          hint={t('managerialHoursHint')}
          step="any"
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('saveButton')}
        </Button>
      </form>

      <SuspiciousValueDialog
        value={pendingConfirmValue}
        onCancel={handleCancelSuspiciousValue}
        onConfirm={handleConfirmSuspiciousValue}
      />
    </Form>
  );
}
