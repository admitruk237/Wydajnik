'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Calendar } from '@/shared/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { dateStrToTs, formatFullDate, formatNumber } from '@/shared/lib/format';
import type { ProductivityMeasure } from '@/entities/settings';
import type { AppLocale } from '@/i18n/routing';
import {
  DATE_PICKER_LOCALES,
  START_TIME_PLACEHOLDER,
  END_TIME_PLACEHOLDER,
} from '../model/constants';
import { formatTimeInput } from '../model/formatTimeInput';
import { useEntryForm } from '../model/useEntryForm';

interface Props {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

function isFutureDate(day: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return day.getTime() > today.getTime();
}

export function EntryForm({ initialDate, productivityMeasure, onSaved }: Props) {
  const t = useTranslations('log');
  const tCommon = useTranslations('common');
  const locale = useLocale();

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
        <div className="space-y-1">
          <Label htmlFor="date">{t('date')}</Label>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                id="date"
                type="button"
                variant="outline"
                className="w-full justify-start text-left font-normal"
              >
                <CalendarIcon className="h-4 w-4" />
                {formatFullDate(date, locale)}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                selected={new Date(dateStrToTs(date))}
                onSelect={handleDateSelect}
                locale={DATE_PICKER_LOCALES[locale as AppLocale]}
                disabled={isFutureDate}
                onDisabledSelect={handleFutureDateClick}
              />
            </PopoverContent>
          </Popover>
        </div>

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

      <Dialog
        open={pendingConfirmValue !== null}
        onOpenChange={(open) => !open && handleCancelSuspiciousValue()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('suspiciousPointsConfirmTitle')}</DialogTitle>
            <DialogDescription>
              {pendingConfirmValue &&
                t('suspiciousPointsConfirmDescription', {
                  value: formatNumber(pendingConfirmValue.totalValue),
                })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelSuspiciousValue}>
              {tCommon('no')}
            </Button>
            <Button onClick={handleConfirmSuspiciousValue}>{tCommon('yes')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Form>
  );
}
