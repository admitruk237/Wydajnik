import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { entriesQueryKeyPrefix } from '@/entities/entry';
import {
  useDeleteScheduleDayMutation,
  useSaveScheduleMutation,
  useScheduleQuery,
} from '@/entities/schedule';
import { buildLeaveDays, groupLeaveRanges, type LeaveRange, type LeaveType } from './leaveDays';

export interface LeaveAvailability {
  isContractEmployment: boolean;
  agencyPaysVacation: boolean;
  agencyPaysSickLeave: boolean;
}

interface LeavePreview {
  dayCount: number;
  hours: number;
}

interface UseLeaveDaysResult {
  availableTypes: LeaveType[];
  ranges: LeaveRange[];
  dialogType: LeaveType | null;
  from: string;
  to: string;
  preview: LeavePreview;
  canSave: boolean;
  isSaving: boolean;
  isRemoving: boolean;
  handleOpen: (type: LeaveType) => void;
  handleOpenChange: (open: boolean) => void;
  handleFromChange: (value: string) => void;
  handleToChange: (value: string) => void;
  handleSave: () => Promise<void>;
  handleRemove: (range: LeaveRange) => Promise<void>;
}

const CONTRACT_LEAVE_TYPES: LeaveType[] = ['vacation', 'sick', 'childcare'];

function availableLeaveTypes(availability: LeaveAvailability): LeaveType[] {
  if (availability.isContractEmployment) return CONTRACT_LEAVE_TYPES;
  return [
    ...(availability.agencyPaysVacation ? (['vacation'] as const) : []),
    ...(availability.agencyPaysSickLeave ? (['sick'] as const) : []),
  ];
}

function defaultDate(month: string): string {
  const today = new Date();
  const todayMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  return todayMonth === month
    ? `${todayMonth}-${String(today.getDate()).padStart(2, '0')}`
    : `${month}-01`;
}

export function useLeaveDays(month: string, availability: LeaveAvailability): UseLeaveDaysResult {
  const t = useTranslations('leaveDays');
  const queryClient = useQueryClient();
  const saveScheduleMutation = useSaveScheduleMutation();
  const deleteScheduleDayMutation = useDeleteScheduleDayMutation();
  const [dialogType, setDialogType] = useState<LeaveType | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const monthSchedule = useScheduleQuery(month);
  const fromSchedule = useScheduleQuery(from ? from.slice(0, 7) : month);
  const toSchedule = useScheduleQuery(to ? to.slice(0, 7) : month);

  const ranges = useMemo(() => groupLeaveRanges(monthSchedule.data?.days ?? []), [monthSchedule.data]);
  const leaveDays = useMemo(
    () =>
      dialogType
        ? buildLeaveDays(dialogType, from, to, [
            ...(fromSchedule.data?.days ?? []),
            ...(toSchedule.data?.days ?? []),
          ])
        : [],
    [dialogType, from, to, fromSchedule.data, toSchedule.data]
  );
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
    setDialogType(type);
  }

  function handleOpenChange(open: boolean) {
    if (!open) setDialogType(null);
  }

  function handleFromChange(value: string) {
    setFrom(value);
    if (!to || value > to) setTo(value);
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
      await Promise.all(range.dates.map((date) => deleteScheduleDayMutation.mutateAsync(date)));
      await refreshPay();
    } catch {
      toast.error(t('removeError'));
    }
  }

  return {
    availableTypes: availableLeaveTypes(availability),
    ranges,
    dialogType,
    from,
    to,
    preview,
    canSave: leaveDays.length > 0 && !isSaving,
    isSaving,
    isRemoving: deleteScheduleDayMutation.isPending,
    handleOpen,
    handleOpenChange,
    handleFromChange,
    handleToChange: setTo,
    handleSave,
    handleRemove,
  };
}
