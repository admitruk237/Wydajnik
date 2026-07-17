'use client';

import { useEffect, useState } from 'react';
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { dateStrToTs, formatFullDate } from '@/shared/lib/format';
import {
  useMonthQuery,
  useUpsertEntryMutation,
  useDeleteEntryMutation,
  currentMonthString,
} from '@/entities/entry';
import type { ProductivityMeasure } from '@/entities/settings';
import type { AppLocale } from '@/i18n/routing';
import { createEntryFormSchema, type EntryFormInput, type EntryFormOutput } from '../model/schema';
import { DATE_PICKER_LOCALES } from '../model/constants';
import { DeleteEntryDialog } from './DeleteEntryDialog';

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
  const locale = useLocale();
  const [date, setDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const schema = createEntryFormSchema(tv);

  type FormInput = EntryFormInput;
  type FormOutput = EntryFormOutput;

  const form = useForm<FormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      date,
      totalValue: '' as unknown as undefined,
      startTime: '',
      endTime: '',
    },
  });

  const monthQuery = useMonthQuery(date.slice(0, 7));

  // Prefill the form once the month's data has loaded for the selected date.
  useEffect(() => {
    if (!monthQuery.data) return;
    const existing = monthQuery.data.days.find((day) => day.date === date);
    if (existing) {
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime,
        endTime: existing.endTime,
      });
    } else {
      form.reset({
        date,
        totalValue: '' as unknown as undefined,
        startTime: '',
        endTime: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, monthQuery.data]);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  const existingEntry = monthQuery.data?.days.find((day) => day.date === date) ?? null;

  const upsertEntryMutation = useUpsertEntryMutation();
  const deleteEntryMutation = useDeleteEntryMutation();

  async function handleDelete() {
    if (!existingEntry) return;

    try {
      await deleteEntryMutation.mutateAsync(existingEntry.id);
      toast.success(t('deleteSuccess'));
      setDeleteDialogOpen(false);
      onSaved();
    } catch {
      toast.error(t('deleteError'));
    }
  }

  async function onValid(raw: FormInput) {
    // After zod parsing the values are numbers
    const data = raw as unknown as FormOutput;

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
                  step="0.01"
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
                  placeholder="17:00"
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
                  placeholder="03:00"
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

        {existingEntry && (
          <DeleteEntryDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
            onConfirm={handleDelete}
            isDeleting={deleteEntryMutation.isPending}
          />
        )}
      </form>
    </Form>
  );
}

export function defaultDate(): string {
  const now = new Date();
  return `${currentMonthString(now)}-${String(now.getDate()).padStart(2, '0')}`;
}
