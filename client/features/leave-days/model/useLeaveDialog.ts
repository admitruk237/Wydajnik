import { useState } from 'react';
import { toDateStr } from '@/shared/lib/format';
import { canTakeByHours, type LeaveType } from './leaveDays';

type LeaveMode = 'days' | 'hours';
type LeavePicker = 'from' | 'to';

export interface UseLeaveDialogResult {
  type: LeaveType | null;
  mode: LeaveMode;
  canChooseHours: boolean;
  isHourly: boolean;
  from: string;
  to: string;
  startTime: string;
  endTime: string;
  openPicker: LeavePicker | null;
  open: (type: LeaveType) => void;
  close: () => void;
  handleModeChange: (mode: LeaveMode) => void;
  handlePickerOpenChange: (picker: LeavePicker, open: boolean) => void;
  handleFromSelect: (date: Date) => void;
  handleToSelect: (date: Date) => void;
  handleStartTimeChange: (value: string) => void;
  handleEndTimeChange: (value: string) => void;
}

function firstDayOf(month: string): string {
  return `${month}-01`;
}

function defaultLeaveDate(month: string): string {
  const today = toDateStr(new Date());
  return today.startsWith(month) ? today : firstDayOf(month);
}

export function useLeaveDialog(month: string): UseLeaveDialogResult {
  const [type, setType] = useState<LeaveType | null>(null);
  const [mode, setMode] = useState<LeaveMode>('days');
  const [from, setFrom] = useState(() => firstDayOf(month));
  const [to, setTo] = useState(() => firstDayOf(month));
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [openPicker, setOpenPicker] = useState<LeavePicker | null>(null);
  const canChooseHours = type !== null && canTakeByHours(type);
  const isHourly = canChooseHours && mode === 'hours';

  function open(nextType: LeaveType) {
    const date = defaultLeaveDate(month);
    setFrom(date);
    setTo(date);
    setStartTime('');
    setEndTime('');
    setMode('days');
    setType(nextType);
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

  return {
    type,
    mode,
    canChooseHours,
    isHourly,
    from,
    to,
    startTime,
    endTime,
    openPicker,
    open,
    close: () => setType(null),
    handleModeChange: setMode,
    handlePickerOpenChange: (picker, isOpen) => setOpenPicker(isOpen ? picker : null),
    handleFromSelect,
    handleToSelect,
    handleStartTimeChange: setStartTime,
    handleEndTimeChange: setEndTime,
  };
}
