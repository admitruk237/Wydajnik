'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
import {
  useMonthQuery,
  useUpsertEntryMutation,
  currentMonthString,
  IMPLAUSIBLE_DAILY_POINTS,
} from '@/entities/entry';
import type { ProductivityMeasure } from '@/entities/settings';
import type { AppLocale } from '@/i18n/routing';
import { createEntryFormSchema, type EntryFormInput, type EntryFormOutput } from '../model/schema';
import {
  DATE_PICKER_LOCALES,
  START_TIME_PLACEHOLDER,
  END_TIME_PLACEHOLDER,
} from '../model/constants';
import { sumPriorDaysTotal, computeCounterDiff } from '../model/counterDiff';

interface Props {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function isFutureDate(day: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return day.getTime() > today.getTime();
}

export function EntryForm({ initialDate, productivityMeasure, onSaved }: Props) {
  const t = useTranslations('log');
  const tv = useTranslations('validation');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [date, setDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [counterValue, setCounterValue] = useState('');
  const [pendingConfirmValue, setPendingConfirmValue] = useState<EntryFormOutput | null>(null);

  const schema = createEntryFormSchema(tv);

  type FormInput = EntryFormInput;
  type FormOutput = EntryFormOutput;

  const form = useForm<FormInput, unknown, FormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: {
      date,
      totalValue: '' as unknown as undefined,
      startTime: '',
      endTime: '',
    },
  });

  const monthQuery = useMonthQuery(date.slice(0, 7));
  const hasPrefilledOnce = useRef(false);

  // Prefill the form once the month's data has loaded for the selected date.
  // If the user picks a different date afterward and that date already has a
  // saved entry, load it (they're now editing that day). If it doesn't, leave
  // whatever they've already typed alone — a wrong initial date pick shouldn't
  // wipe out values entered before the correction.
  useEffect(() => {
    if (!monthQuery.data) return;
    const existing = monthQuery.data.days.find((day) => day.date === date);
    if (existing) {
      setCounterValue('');
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime ?? '',
        endTime: existing.endTime ?? '',
      });
    } else if (!hasPrefilledOnce.current) {
      setCounterValue('');
      form.reset({
        date,
        totalValue: '' as unknown as undefined,
        startTime: '',
        endTime: '',
      });
    }
    hasPrefilledOnce.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, monthQuery.data]);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  // Recomputes whenever the raw counter value, the date, or the month's
  // loaded days change — not just on keystroke. EntryDialog remounts
  // EntryForm fresh on every open, so `monthQuery.data` is frequently still
  // loading when the user starts typing; a one-shot calculation in the
  // onChange handler would silently use an empty prior-days total (0) and
  // save the raw scanner reading instead of the diff.
  useEffect(() => {
    if (!monthQuery.data) return;
    if (counterValue === '') return;
    const parsed = Number(counterValue);
    if (Number.isNaN(parsed)) return;
    const priorDaysTotal = sumPriorDaysTotal(monthQuery.data.days, date);
    const diff = computeCounterDiff(parsed, priorDaysTotal);
    form.setValue('totalValue', String(diff));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counterValue, date, monthQuery.data]);

  function handleCounterValueChange(raw: string) {
    setCounterValue(raw);
  }

  const upsertEntryMutation = useUpsertEntryMutation();

  async function performSave(data: FormOutput) {
    const dto = {
      date,
      totalValue: data.totalValue,
      startTime: data.startTime,
      endTime: data.endTime,
    };

    // Optimistic toast
    toast.success(t('saveSuccess'));

    try {
      await upsertEntryMutation.mutateAsync(dto);
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function onValid(data: FormOutput) {
    if (data.totalValue > IMPLAUSIBLE_DAILY_POINTS) {
      setPendingConfirmValue(data);
      return;
    }

    await performSave(data);
  }

  async function handleConfirmSuspiciousValue() {
    if (!pendingConfirmValue) return;
    const data = pendingConfirmValue;
    setPendingConfirmValue(null);
    await performSave(data);
  }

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
                onSelect={(selected) => {
                  const year = selected.getFullYear();
                  const month = String(selected.getMonth() + 1).padStart(2, '0');
                  const day = String(selected.getDate()).padStart(2, '0');
                  setDate(`${year}-${month}-${day}`);
                  setCalendarOpen(false);
                }}
                locale={DATE_PICKER_LOCALES[locale as AppLocale]}
                disabled={isFutureDate}
                onDisabledSelect={() => toast.error(t('futureDateError'))}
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
        onOpenChange={(open) => !open && setPendingConfirmValue(null)}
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
            <Button variant="outline" onClick={() => setPendingConfirmValue(null)}>
              {tCommon('no')}
            </Button>
            <Button onClick={handleConfirmSuspiciousValue}>{tCommon('yes')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Form>
  );
}

export function defaultDate(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return `${currentMonthString(yesterday)}-${String(yesterday.getDate()).padStart(2, '0')}`;
}
