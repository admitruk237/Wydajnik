import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { entriesQueryKeyPrefix } from '@/entities/entry';
import {
  useDeleteScheduleDayMutation,
  useSaveScheduleMutation,
  useScheduleQuery,
  type ScheduleDay,
} from '@/entities/schedule';
import { monthOf } from '@/shared/lib/calendar';
import {
  buildLeaveDays,
  buildPartialLeaveDay,
  canTakeByHours,
  groupLeaveRanges,
  withoutPartialLeave,
  type LeaveRange,
} from './leaveDays';
import { useLeaveDialog, type UseLeaveDialogResult } from './useLeaveDialog';

export interface LeavePreview {
  dayCount: number;
  hours: number;
}

interface UseLeaveDaysResult {
  dialog: UseLeaveDialogResult;
  ranges: LeaveRange[];
  preview: LeavePreview;
  canSave: boolean;
  isSaving: boolean;
  isRemoving: boolean;
  handleSave: () => Promise<void>;
  handleRemove: (range: LeaveRange) => Promise<void>;
}

export function useLeaveDays(month: string): UseLeaveDaysResult {
  const t = useTranslations('leaveDays');
  const queryClient = useQueryClient();
  const saveScheduleMutation = useSaveScheduleMutation();
  const deleteScheduleDayMutation = useDeleteScheduleDayMutation();
  const dialog = useLeaveDialog(month);
  const { type, isHourly, from, to, startTime, endTime } = dialog;

  const { data: monthSchedule } = useScheduleQuery(month);
  const { data: fromSchedule } = useScheduleQuery(monthOf(from));
  const { data: toSchedule } = useScheduleQuery(monthOf(to));

  const ranges = useMemo(() => groupLeaveRanges(monthSchedule?.days ?? []), [monthSchedule]);
  const knownDays = useMemo(
    () => [...(fromSchedule?.days ?? []), ...(toSchedule?.days ?? [])],
    [fromSchedule, toSchedule]
  );

  const leaveDays = useMemo((): ScheduleDay[] => {
    if (!type) return [];
    if (isHourly && canTakeByHours(type)) {
      const plan = knownDays.find((day) => day.date === from);
      const day = buildPartialLeaveDay(type, from, startTime, endTime, plan);
      return day ? [day] : [];
    }
    return buildLeaveDays(type, from, to, knownDays);
  }, [type, isHourly, from, to, startTime, endTime, knownDays]);

  const isSaving = saveScheduleMutation.isPending;

  async function refreshPay() {
    await queryClient.invalidateQueries({ queryKey: entriesQueryKeyPrefix });
  }

  async function handleSave() {
    if (leaveDays.length === 0) return;
    try {
      await saveScheduleMutation.mutateAsync({ days: leaveDays });
      await refreshPay();
      toast.success(t('saveSuccess'));
      dialog.close();
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function handleRemove(range: LeaveRange) {
    try {
      if (range.partialStart) {
        const day = monthSchedule?.days.find((candidate) => candidate.date === range.from);
        if (day) await saveScheduleMutation.mutateAsync({ days: [withoutPartialLeave(day)] });
      } else {
        await Promise.all(range.dates.map((date) => deleteScheduleDayMutation.mutateAsync(date)));
      }
      await refreshPay();
    } catch {
      toast.error(t('removeError'));
    }
  }

  return {
    dialog,
    ranges,
    preview: {
      dayCount: leaveDays.length,
      hours: leaveDays.reduce((sum, day) => sum + (day.leaveHours ?? 0), 0),
    },
    canSave: leaveDays.length > 0 && !isSaving,
    isSaving,
    isRemoving: deleteScheduleDayMutation.isPending || isSaving,
    handleSave,
    handleRemove,
  };
}
