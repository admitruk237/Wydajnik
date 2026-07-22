import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useMonthQuery,
  useUpsertEntryMutation,
  IMPLAUSIBLE_DAILY_POINTS,
} from '@/entities/entry';
import { createEntryFormSchema, type EntryFormInput, type EntryFormOutput } from './schema';
import { sumPriorDaysTotal, computeCounterDiff, isCounterValueValid } from './counterDiff';

interface UseEntryFormResult {
  date: string;
  calendarOpen: boolean;
  setCalendarOpen: (open: boolean) => void;
  handleDateSelect: (selected: Date) => void;
  handleFutureDateClick: () => void;
  counterValue: string;
  handleCounterValueChange: (raw: string) => void;
  form: UseFormReturn<EntryFormInput, unknown, EntryFormOutput>;
  onValid: (data: EntryFormOutput) => Promise<void>;
  pendingConfirmValue: EntryFormOutput | null;
  handleCancelSuspiciousValue: () => void;
  handleConfirmSuspiciousValue: () => Promise<void>;
}

export function useEntryForm(initialDate: string, onSaved: () => void): UseEntryFormResult {
  const t = useTranslations('log');
  const tv = useTranslations('validation');
  const [date, setDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [counterValue, setCounterValue] = useState('');
  const [pendingConfirmValue, setPendingConfirmValue] = useState<EntryFormOutput | null>(null);

  const schema = createEntryFormSchema(tv);

  const form = useForm<EntryFormInput, unknown, EntryFormOutput>({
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

  // Recomputes whenever the raw counter value, the date, or the month's
  // loaded days change — not just on keystroke. EntryDialog remounts
  // EntryForm fresh on every open, so `monthQuery.data` is frequently still
  // loading when the user starts typing; a one-shot calculation in the
  // onChange handler would silently use an empty prior-days total (0) and
  // save the raw scanner reading instead of the diff.
  useEffect(() => {
    if (!monthQuery.data) return;
    if (counterValue === '') {
      form.clearErrors('totalValue');
      return;
    }
    const parsed = Number(counterValue);
    if (Number.isNaN(parsed)) return;
    const priorDaysTotal = sumPriorDaysTotal(monthQuery.data.days, date);
    if (!isCounterValueValid(parsed, priorDaysTotal)) {
      form.setValue('totalValue', '' as unknown as undefined);
      form.setError('totalValue', { type: 'manual', message: t('counterValueTooLow') });
      return;
    }
    form.clearErrors('totalValue');
    form.setValue('totalValue', String(computeCounterDiff(parsed, priorDaysTotal)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counterValue, date, monthQuery.data]);

  function handleCounterValueChange(raw: string) {
    setCounterValue(raw);
  }

  function handleDateSelect(selected: Date) {
    const year = selected.getFullYear();
    const month = String(selected.getMonth() + 1).padStart(2, '0');
    const day = String(selected.getDate()).padStart(2, '0');
    setDate(`${year}-${month}-${day}`);
    setCalendarOpen(false);
  }

  function handleFutureDateClick() {
    toast.error(t('futureDateError'));
  }

  const upsertEntryMutation = useUpsertEntryMutation();

  async function performSave(data: EntryFormOutput) {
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

  async function onValid(data: EntryFormOutput) {
    if (data.totalValue > IMPLAUSIBLE_DAILY_POINTS) {
      setPendingConfirmValue(data);
      return;
    }

    await performSave(data);
  }

  function handleCancelSuspiciousValue() {
    setPendingConfirmValue(null);
  }

  async function handleConfirmSuspiciousValue() {
    if (!pendingConfirmValue) return;
    const data = pendingConfirmValue;
    setPendingConfirmValue(null);
    await performSave(data);
  }

  return {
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
  };
}
