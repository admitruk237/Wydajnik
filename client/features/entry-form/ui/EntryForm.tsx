'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { Button } from '@/shared/ui/button';
import type { ProductivityMeasure } from '@/entities/settings';
import { START_TIME_PLACEHOLDER, END_TIME_PLACEHOLDER } from '../model/constants';
import { formatTimeInput } from '../model/formatTimeInput';
import { useEntryForm } from '../model/useEntryForm';
import { EntryDateField } from './EntryDateField';
import { SuspiciousValueDialog } from './SuspiciousValueDialog';

interface Props {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

export function EntryForm({ initialDate, productivityMeasure, onSaved }: Props) {
  const t = useTranslations('log');

  const {
    date,
    calendarOpen,
    setCalendarOpen,
    handleDateSelect,
    handleFutureDateClick,
    counterValue,
    handleCounterValueChange,
    form,
    onValid,
    pendingConfirmValue,
    handleCancelSuspiciousValue,
    handleConfirmSuspiciousValue,
  } = useEntryForm(initialDate, onSaved);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <EntryDateField
          date={date}
          open={calendarOpen}
          onOpenChange={setCalendarOpen}
          onDateSelect={handleDateSelect}
          onDisabledSelect={handleFutureDateClick}
        />

        {productivityMeasure === 'points' && (
          <div className="space-y-1">
            <Label htmlFor="counterValue">{t('counterValue')}</Label>
            <Input
              id="counterValue"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={counterValue}
              onChange={(e) => handleCounterValueChange(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">{t('counterValueHint')}</p>
          </div>
        )}

        <FormField
          control={form.control}
          name="totalValue"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{totalValueLabel}</FormLabel>
              <FormControl>
                <Input
                  id="totalValue"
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

        <FormField
          control={form.control}
          name="startTime"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('startTime')}</FormLabel>
              <FormControl>
                <Input
                  id="startTime"
                  type="text"
                  inputMode="numeric"
                  placeholder={START_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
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
                  id="endTime"
                  type="text"
                  inputMode="numeric"
                  placeholder={END_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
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
