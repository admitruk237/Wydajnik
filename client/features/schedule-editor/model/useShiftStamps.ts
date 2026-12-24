import { useMemo, useState } from 'react';
import { shiftKey, type ScheduleDay } from '@/entities/schedule';
import { getShiftDuration, type ShiftDuration } from '@/shared/lib/shiftDuration';
import {
  collectShiftStamps,
  isValidShiftTimes,
  type ScheduleBrush,
  type ShiftTimes,
} from './scheduleDraft';

const EMPTY_SHIFT: ShiftTimes = { start: '', end: '' };

export interface UseShiftStampsResult {
  stamps: ShiftTimes[];
  brush: ScheduleBrush | null;
  isCustomFormOpen: boolean;
  customShift: ShiftTimes;
  customShiftDuration: ShiftDuration | null;
  canAddCustomShift: boolean;
  handleBrushSelect: (brush: ScheduleBrush) => void;
  handleCustomFormToggle: () => void;
  handleCustomStartChange: (start: string) => void;
  handleCustomEndChange: (end: string) => void;
  handleCustomShiftAdd: () => void;
}

function uniqueStamps(stamps: ShiftTimes[]): ShiftTimes[] {
  return [...new Map(stamps.map((stamp) => [shiftKey(stamp.start, stamp.end), stamp])).values()];
}

function defaultBrush(stamps: ShiftTimes[], isShiftTimeRequired: boolean): ScheduleBrush | null {
  if (stamps.length > 0) return { kind: 'shift', ...stamps[0] };
  return isShiftTimeRequired ? null : { kind: 'work' };
}

export function useShiftStamps(
  knownDays: ScheduleDay[],
  isShiftTimeRequired: boolean
): UseShiftStampsResult {
  const [selectedBrush, setSelectedBrush] = useState<ScheduleBrush | null>(null);
  const [customStamps, setCustomStamps] = useState<ShiftTimes[]>([]);
  const [customShift, setCustomShift] = useState(EMPTY_SHIFT);
  const [customFormChoice, setCustomFormChoice] = useState<boolean | null>(null);

  const stamps = useMemo(
    () => uniqueStamps([...collectShiftStamps(knownDays), ...customStamps]),
    [knownDays, customStamps]
  );
  const brush = useMemo(
    () => selectedBrush ?? defaultBrush(stamps, isShiftTimeRequired),
    [selectedBrush, stamps, isShiftTimeRequired]
  );
  const isCustomFormOpen = customFormChoice ?? (stamps.length === 0 && isShiftTimeRequired);
  const canAddCustomShift = isValidShiftTimes(customShift);

  function handleCustomShiftAdd() {
    if (!canAddCustomShift) return;
    setCustomStamps((current) => [...current, customShift]);
    setSelectedBrush({ kind: 'shift', ...customShift });
    setCustomShift(EMPTY_SHIFT);
    setCustomFormChoice(false);
  }

  return {
    stamps,
    brush,
    isCustomFormOpen,
    customShift,
    customShiftDuration: getShiftDuration(customShift.start, customShift.end),
    canAddCustomShift,
    handleBrushSelect: setSelectedBrush,
    handleCustomFormToggle: () => setCustomFormChoice(!isCustomFormOpen),
    handleCustomStartChange: (start) => setCustomShift((current) => ({ ...current, start })),
    handleCustomEndChange: (end) => setCustomShift((current) => ({ ...current, end })),
    handleCustomShiftAdd,
  };
}
