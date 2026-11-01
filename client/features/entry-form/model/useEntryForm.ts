import { useEffect, useRef, useState } from 'react';
import { toDateStr } from '@/shared/lib/format';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { meQueryKey } from '@/entities/user';
import {
  useMonthQuery,
  useUpsertEntryMutation,
  type MonthResponse,
  IMPLAUSIBLE_DAILY_POINTS,
} from '@/entities/entry';
import { useScheduleQuery } from '@/entities/schedule';
import { createEntryFormSchema, type EntryFormInput, type EntryFormOutput } from './schema';
import { sumPriorDaysTotal, computeCounterDiff, isCounterValueValid } from './counterDiff';
import { resolveDefaultShiftTimes, shouldReplaceShiftTime, type ShiftTimes } from './defaultShiftTimes';

interface UseEntryFormResult {
  date: string;
  calendarOpen: boolean;
  setCalendarOpen: (open: boolean) => void;
  handleDateSelect: (selected: Date) => void;
  handleFutureDateClick: () => void;
  today: Date;
  isFutureDate: (day: Date) => boolean;
  counterValue: string;
  handleCounterValueChange: (raw: string) => void;
  form: UseFormReturn<EntryFormInput, unknown, EntryFormOutput>;
  onValid: (data: EntryFormOutput) => Promise<void>;
  pendingConfirmValue: EntryFormOutput | null;
  handleCancelSuspiciousValue: () => void;
  handleConfirmSuspiciousValue: () => Promise<void>;
}

function isFutureDate(day: Date): boolean {
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return day.getTime() > endOfToday.getTime();
}

function hasUserInput(values: EntryFormInput): boolean {
  return Boolean(values.totalValue) || Boolean(values.startTime) || Boolean(values.endTime);
}

export function useEntryForm(
  initialDate: string,
  onSaved: (savedDate: string) => void
): UseEntryFormResult {
  const queryClient = useQueryClient();
  const t = useTranslations('log');
  const tv = useTranslations('validation');
  const [date, setDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [today] = useState(() => new Date());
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
  const scheduleQuery = useScheduleQuery(date.slice(0, 7));
  const [prefillSource, setPrefillSource] = useState<{
    date: string;
    data: MonthResponse | undefined;
  }>({ date, data: undefined });
  const hasPrefilledOnce = useRef(false);
  const lastAutoFilledTimes = useRef<ShiftTimes>({ startTime: '', endTime: '' });

  function applyDefaultShiftTimes(times: ShiftTimes) {
    (['startTime', 'endTime'] as const).forEach((field) => {
      if (shouldReplaceShiftTime(form.getValues(field), lastAutoFilledTimes.current[field])) {
        form.setValue(field, times[field]);
      }
    });
    lastAutoFilledTimes.current = times;
  }

  if (
    monthQuery.data &&
    (prefillSource.date !== date || prefillSource.data !== monthQuery.data)
  ) {
    setPrefillSource({ date, data: monthQuery.data });
    const hasSavedEntry = monthQuery.data.days.some((day) => day.date === date);
    if (hasSavedEntry) setCounterValue('');
  }

  // Prefill the form once the month's data has loaded for the selected date.
  // If the user picks a different date afterward and that date already has a
  // saved entry, load it (they're now editing that day). If it doesn't, leave
  // whatever they've already typed alone — a wrong initial date pick shouldn't
  // wipe out values entered before the correction.
  useEffect(() => {
    if (!monthQuery.data) return;
    const existing = monthQuery.data.days.find((day) => day.date === date);
    if (existing) {
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime ?? '',
        endTime: existing.endTime ?? '',
      });
      lastAutoFilledTimes.current = { startTime: '', endTime: '' };
    } else {
      const defaultTimes = resolveDefaultShiftTimes({
        date,
        scheduleDays: scheduleQuery.data?.days,
        entryDays: monthQuery.data.days,
      });
      if (!hasPrefilledOnce.current && !hasUserInput(form.getValues())) {
        form.reset({
          date,
          totalValue: '' as unknown as undefined,
          startTime: defaultTimes.startTime,
          endTime: defaultTimes.endTime,
        });
        lastAutoFilledTimes.current = defaultTimes;
      } else {
        applyDefaultShiftTimes(defaultTimes);
      }
    }
    hasPrefilledOnce.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, monthQuery.data]);

  useEffect(() => {
    if (!monthQuery.data || !hasPrefilledOnce.current) return;
    if (monthQuery.data.days.some((day) => day.date === date)) return;
    applyDefaultShiftTimes(
      resolveDefaultShiftTimes({
        date,
        scheduleDays: scheduleQuery.data?.days,
        entryDays: monthQuery.data.days,
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleQuery.data]);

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
    setDate(toDateStr(selected));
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
    today,
    isFutureDate,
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
