import { useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { IMPLAUSIBLE_DAILY_POINTS, useMonthQuery, useUpsertEntryMutation } from '@/entities/entry';
import { useScheduleQuery } from '@/entities/schedule';
import { meQueryKey } from '@/entities/user';
import { monthOf } from '@/shared/lib/calendar';
import { createEntryFormSchema, type EntryFormInput, type EntryFormOutput } from './schema';
import { useCounterValue } from './useCounterValue';
import { useEntryPrefill } from './useEntryPrefill';

interface UseEntryFormResult {
  date: string;
  handleDateChange: (date: string) => void;
  counterValue: string;
  handleCounterValueChange: (raw: string) => void;
  form: UseFormReturn<EntryFormInput, unknown, EntryFormOutput>;
  onValid: (data: EntryFormOutput) => Promise<void>;
  pendingConfirmValue: EntryFormOutput | null;
  handleCancelSuspiciousValue: () => void;
  handleConfirmSuspiciousValue: () => Promise<void>;
}

export function useEntryForm(
  initialDate: string,
  onSaved: (savedDate: string) => void
): UseEntryFormResult {
  const queryClient = useQueryClient();
  const t = useTranslations('log');
  const tv = useTranslations('validation');
  const [date, setDate] = useState(initialDate);
  const [pendingConfirmValue, setPendingConfirmValue] = useState<EntryFormOutput | null>(null);
  const upsertEntryMutation = useUpsertEntryMutation();

  const schema = useMemo(() => createEntryFormSchema(tv), [tv]);
  const form = useForm<EntryFormInput, unknown, EntryFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: { totalValue: '', startTime: '', endTime: '', managerialHours: '' },
  });

  const month = monthOf(date);
  const { data: monthData } = useMonthQuery(month);
  const { data: schedule } = useScheduleQuery(month);
  useEntryPrefill({ form, date, monthData, scheduleDays: schedule?.days });
  const { counterValue, handleCounterValueChange } = useCounterValue({ form, date, monthData });

  async function saveEntry(data: EntryFormOutput) {
    toast.success(t('saveSuccess'));
    try {
      await upsertEntryMutation.mutateAsync({ date, ...data });
      void queryClient.invalidateQueries({ queryKey: meQueryKey });
      onSaved(date);
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function onValid(data: EntryFormOutput) {
    if (data.totalValue > IMPLAUSIBLE_DAILY_POINTS) {
      setPendingConfirmValue(data);
      return;
    }
    await saveEntry(data);
  }

  async function handleConfirmSuspiciousValue() {
    if (!pendingConfirmValue) return;
    setPendingConfirmValue(null);
    await saveEntry(pendingConfirmValue);
  }

  return {
    date,
    handleDateChange: setDate,
    counterValue,
    handleCounterValueChange,
    form,
    onValid,
    pendingConfirmValue,
    handleCancelSuspiciousValue: () => setPendingConfirmValue(null),
    handleConfirmSuspiciousValue,
  };
}
