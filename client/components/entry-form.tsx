'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { getMonth, upsertEntry } from '@/lib/api/entries';
import { currentMonthString } from '@/lib/month';
import { requiredNumber } from '@/lib/validation';
import type { ProductivityMeasure } from '@/lib/types';
import { useRouter } from '@/i18n/navigation';

interface EntryFormProps {
  date: string;
  productivityMeasure: ProductivityMeasure;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function EntryForm({ date, productivityMeasure }: EntryFormProps) {
  const t = useTranslations('log');
  const tv = useTranslations('validation');
  const router = useRouter();

  const schema = z
    .object({
      date: z.string().min(1, tv('required')),
      totalValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      startTime: z.string().regex(TIME_PATTERN, tv('required')),
      endTime: z.string().regex(TIME_PATTERN, tv('required')),
    })
    .refine((d) => d.startTime !== d.endTime, {
      message: tv('minLessThanMax'),
      path: ['endTime'],
    });

  // Use the INPUT type (strings for number fields) so RHF fields hold raw input values
  type FormInput = z.input<typeof schema>;
  // The OUTPUT type (numbers) is what the submit handler receives after zod parsing
  type FormOutput = z.output<typeof schema>;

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

  // Load existing entry for this date
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const month = date.slice(0, 7);
        const result = await getMonth(month);
        if (cancelled) return;
        const existing = result.days.find((day) => day.date === date);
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
      } catch {
        // silently ignore load errors
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [date, form]);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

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
      await upsertEntry(dto);
    } catch {
      toast.error(t('saveError'));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onValid)}>
            <div className="space-y-1">
              <Label htmlFor="date">{t('date')}</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => {
                  if (e.target.value) {
                    router.replace(`/log?date=${e.target.value}`);
                  }
                }}
              />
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
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export function defaultDate(): string {
  const now = new Date();
  return `${currentMonthString(now)}-${String(now.getDate()).padStart(2, '0')}`;
}
