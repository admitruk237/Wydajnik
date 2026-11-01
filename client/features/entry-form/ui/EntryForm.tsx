'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@/shared/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form';
import { Button } from '@/shared/ui/button';
import { DatePickerField } from '@/shared/ui/date-picker-field';
import type { ProductivityMeasure } from '@/entities/settings';
import { START_TIME_PLACEHOLDER, END_TIME_PLACEHOLDER } from '../model/constants';
import { completeTimeInput, formatTimeInput } from '@/shared/lib/timeInput';
import { useEntryForm } from '../model/useEntryForm';
import { CounterValueField } from './CounterValueField';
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
    calendarOpen,
    setCalendarOpen,
    handleDateSelect,
    handleFutureDateClick,
    today,
    isFutureDate,
    counterValue,
    handleCounterValueChange,
    form,
    onValid,
    pendingConfirmValue,
    handleCancelSuspiciousValue,
    handleConfirmSuspiciousValue,
  } = useEntryForm(initialDate, onSaved);

  const totalValueLabel =
    productivityMeasure === 'packages' ? t('totalValuePackages') : t('totalValuePoints');

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <DatePickerField
          id="entry-date"
          label={t('date')}
          value={date}
          open={calendarOpen}
          onOpenChange={setCalendarOpen}
          onSelect={handleDateSelect}
          disabled={isFutureDate}
          onDisabledSelect={handleFutureDateClick}
          maxDate={today}
        />

        <FormField
          control={form.control}
          name="totalValue"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{totalValueLabel}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  {...field}
                  value={(field.value as string | undefined) ?? ''}
                  onChange={(e) => field.onChange(e.target.value)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {productivityMeasure === 'points' && (
          <CounterValueField value={counterValue} onValueChange={handleCounterValueChange} />
        )}

        <FormField
          control={form.control}
          name="startTime"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('startTime')}</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder={START_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
                  onBlur={(e) => {
                    field.onChange(completeTimeInput(e.target.value));
                    field.onBlur();
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="endTime"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('endTime')}</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder={END_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
                  onBlur={(e) => {
                    field.onChange(completeTimeInput(e.target.value));
                    field.onBlur();
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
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
