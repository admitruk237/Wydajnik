import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { entriesQueryKeyPrefix } from '@/entities/entry';
import {
  useDeleteScheduleDayMutation,
  useSaveScheduleMutation,
  useScheduleQuery,
  type ScheduleDay,
} from '@/entities/schedule';
import { toDateStr } from '@/shared/lib/format';
import { formatTimeInput } from '@/shared/lib/timeInput';
import {
  buildLeaveDays,
  buildPartialLeaveDay,
  canTakeByHours,
  groupLeaveRanges,
  withoutPartialLeave,
  type LeaveRange,
  type LeaveType,
} from './leaveDays';

export interface LeaveAvailability {
  isContractEmployment: boolean;
  agencyPaysVacation: boolean;
  agencyPaysSickLeave: boolean;
}

export type LeaveMode = 'days' | 'hours';
export type LeavePicker = 'from' | 'to';

interface LeavePreview {
  dayCount: number;
  hours: number;
}

export interface UseLeaveDaysResult {
  availableTypes: LeaveType[];
  ranges: LeaveRange[];
  dialogType: LeaveType | null;
  mode: LeaveMode;
  canChooseHours: boolean;
  from: string;
  to: string;
  startTime: string;
  endTime: string;
  openPicker: LeavePicker | null;
  preview: LeavePreview;
  canSave: boolean;
  isSaving: boolean;
  isRemoving: boolean;
  handleOpen: (type: LeaveType) => void;
  handleOpenChange: (open: boolean) => void;
  handleModeChange: (mode: LeaveMode) => void;
  handlePickerOpenChange: (picker: LeavePicker, open: boolean) => void;
  handleFromSelect: (date: Date) => void;
  handleToSelect: (date: Date) => void;
  handleStartTimeChange: (value: string) => void;
  handleEndTimeChange: (value: string) => void;
  handleSave: () => Promise<void>;
  handleRemove: (range: LeaveRange) => Promise<void>;
}

const CONTRACT_LEAVE_TYPES: LeaveType[] = ['vacation', 'sick', 'childcare', 'force_majeure'];

function availableLeaveTypes(availability: LeaveAvailability): LeaveType[] {
  if (availability.isContractEmployment) return CONTRACT_LEAVE_TYPES;
  return [
    ...(availability.agencyPaysVacation ? (['vacation'] as const) : []),
    ...(availability.agencyPaysSickLeave ? (['sick'] as const) : []),
  ];
}

function defaultDate(month: string): string {
  const today = toDateStr(new Date());
  return today.startsWith(month) ? today : `${month}-01`;
}

function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function useLeaveDays(month: string, availability: LeaveAvailability): UseLeaveDaysResult {
  const t = useTranslations('leaveDays');
  const queryClient = useQueryClient();
  const saveScheduleMutation = useSaveScheduleMutation();
  const deleteScheduleDayMutation = useDeleteScheduleDayMutation();
  const [dialogType, setDialogType] = useState<LeaveType | null>(null);
  const [mode, setMode] = useState<LeaveMode>('days');
  const [from, setFrom] = useState(`${month}-01`);
  const [to, setTo] = useState(`${month}-01`);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [openPicker, setOpenPicker] = useState<LeavePicker | null>(null);

  const monthSchedule = useScheduleQuery(month);
  const fromSchedule = useScheduleQuery(monthOf(from));
  const toSchedule = useScheduleQuery(monthOf(to));

  const ranges = useMemo(() => groupLeaveRanges(monthSchedule.data?.days ?? []), [monthSchedule.data]);
  const knownDays = useMemo(
    () => [...(fromSchedule.data?.days ?? []), ...(toSchedule.data?.days ?? [])],
    [fromSchedule.data, toSchedule.data]
  );
  const canChooseHours = dialogType !== null && canTakeByHours(dialogType);
  const isHourly = canChooseHours && mode === 'hours';

  const leaveDays = useMemo((): ScheduleDay[] => {
    if (!dialogType) return [];
    if (isHourly && canTakeByHours(dialogType)) {
      const plan = knownDays.find((day) => day.date === from);
      const day = buildPartialLeaveDay(dialogType, from, startTime, endTime, plan);
      return day ? [day] : [];
    }
    return buildLeaveDays(dialogType, from, to, knownDays);
  }, [dialogType, isHourly, from, to, startTime, endTime, knownDays]);

  const preview = {
    dayCount: leaveDays.length,
    hours: leaveDays.reduce((sum, day) => sum + (day.leaveHours ?? 0), 0),
  };
  const isSaving = saveScheduleMutation.isPending;

  async function refreshPay() {
    await queryClient.invalidateQueries({ queryKey: entriesQueryKeyPrefix });
  }

  function handleOpen(type: LeaveType) {
    const date = defaultDate(month);
    setFrom(date);
    setTo(date);
    setStartTime('');
    setEndTime('');
    setMode('days');
    setDialogType(type);
  }

  function handleOpenChange(open: boolean) {
    if (!open) setDialogType(null);
  }

  function handlePickerOpenChange(picker: LeavePicker, open: boolean) {
    setOpenPicker(open ? picker : null);
  }

  function handleFromSelect(date: Date) {
    const value = toDateStr(date);
    setFrom(value);
    if (value > to || isHourly) setTo(value);
    setOpenPicker(null);
  }

  function handleToSelect(date: Date) {
    const value = toDateStr(date);
    setTo(value < from ? from : value);
    setOpenPicker(null);
  }

  async function handleSave() {
    if (leaveDays.length === 0) return;
    try {
      await saveScheduleMutation.mutateAsync({ days: leaveDays });
      await refreshPay();
      toast.success(t('saveSuccess'));
      setDialogType(null);
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function handleRemove(range: LeaveRange) {
    try {
      if (range.partialStart) {
        const day = monthSchedule.data?.days.find((candidate) => candidate.date === range.from);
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
    availableTypes: availableLeaveTypes(availability),
    ranges,
    dialogType,
    mode,
    canChooseHours,
    from,
    to,
    startTime,
    endTime,
    openPicker,
    preview,
    canSave: leaveDays.length > 0 && !isSaving,
    isSaving,
    isRemoving: deleteScheduleDayMutation.isPending || saveScheduleMutation.isPending,
    handleOpen,
    handleOpenChange,
    handleModeChange: setMode,
    handlePickerOpenChange,
    handleFromSelect,
    handleToSelect,
    handleStartTimeChange: (value) => setStartTime(formatTimeInput(value)),
    handleEndTimeChange: (value) => setEndTime(formatTimeInput(value)),
    handleSave,
    handleRemove,
  };
}
