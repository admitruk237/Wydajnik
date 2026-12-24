import { useEffect, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import type { MonthResponse } from '@/entities/entry';
import { computeCounterDiff, isCounterValueValid, sumPriorDaysTotal } from './counterDiff';
import type { EntryFormInput, EntryFormOutput } from './schema';

interface UseCounterValueParams {
  form: UseFormReturn<EntryFormInput, unknown, EntryFormOutput>;
  date: string;
  monthData: MonthResponse | undefined;
}

interface UseCounterValueResult {
  counterValue: string;
  handleCounterValueChange: (raw: string) => void;
}

export function useCounterValue({
  form,
  date,
  monthData,
}: UseCounterValueParams): UseCounterValueResult {
  const t = useTranslations('log');
  const tooLowMessage = t('counterValueTooLow');
  const [counterValue, setCounterValue] = useState('');
  const [source, setSource] = useState({ date, monthData });

  if (monthData && (source.date !== date || source.monthData !== monthData)) {
    setSource({ date, monthData });
    if (monthData.days.some((day) => day.date === date)) setCounterValue('');
  }

  useEffect(() => {
    if (!monthData) return;
    if (counterValue === '') {
      form.clearErrors('totalValue');
      return;
    }
    const counter = Number(counterValue);
    if (Number.isNaN(counter)) return;
    const priorDaysTotal = sumPriorDaysTotal(monthData.days, date);
    if (!isCounterValueValid(counter, priorDaysTotal)) {
      form.setValue('totalValue', '');
      form.setError('totalValue', { type: 'manual', message: tooLowMessage });
      return;
    }
    form.clearErrors('totalValue');
    form.setValue('totalValue', String(computeCounterDiff(counter, priorDaysTotal)));
  }, [form, counterValue, date, monthData, tooLowMessage]);

  return { counterValue, handleCounterValueChange: setCounterValue };
}
