'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/shared/ui/button';
import { Form } from '@/shared/ui/form';
import type { ProductivityMeasure } from '@/entities/settings';
import { useCreateSummaryEntryMutation } from '@/entities/entry';
import {
  createSummaryEntrySchema,
  type SummaryEntryFormInput,
  type SummaryEntryFormOutput,
} from '../model/schema';
import { NumberField } from './NumberField';

interface Props {
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

export function SummaryEntryForm({ productivityMeasure, onSaved }: Props) {
  const t = useTranslations('summaryEntry');
  const tLog = useTranslations('log');
  const tv = useTranslations('validation');

  const schema = createSummaryEntrySchema(tv);

  type FormInput = SummaryEntryFormInput;
  type FormOutput = SummaryEntryFormOutput;

  const form = useForm<FormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      totalValue: '' as unknown as undefined,
      hoursWorked: '' as unknown as undefined,
      nightHours: '' as unknown as undefined,
    },
  });

  const createSummaryEntryMutation = useCreateSummaryEntryMutation();

  const totalValueLabel =
    productivityMeasure === 'packages' ? tLog('totalValuePackages') : tLog('totalValuePoints');

  async function onValid(raw: FormInput) {
    const data = raw as unknown as FormOutput;
    try {
      await createSummaryEntryMutation.mutateAsync({
        totalValue: data.totalValue,
        hoursWorked: data.hoursWorked,
        nightHours: data.nightHours,
      });
      toast.success(t('saveSuccess'));
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <p className="text-sm text-muted-foreground">{t('description')}</p>

        <NumberField control={form.control} name="totalValue" label={totalValueLabel} />

        <NumberField control={form.control} name="hoursWorked" label={t('hoursWorkedLabel')} />

        <NumberField control={form.control} name="nightHours" label={t('nightHoursLabel')} />

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('saveButton')}
        </Button>
      </form>
    </Form>
  );
}
