import { formatShiftLabel, type ScheduleDay } from '@/entities/schedule';
import { isLeaveDay } from './scheduleDraft';

export type ScheduleDayCellKind = 'empty' | 'work' | 'off' | 'leave';

export interface DayCellView {
  kind: ScheduleDayCellKind;
  shiftLabel: string | null;
}

export function dayCellView(day: ScheduleDay | undefined): DayCellView {
  if (!day) return { kind: 'empty', shiftLabel: null };
  if (isLeaveDay(day)) return { kind: 'leave', shiftLabel: null };
  if (day.dayType === 'off') return { kind: 'off', shiftLabel: null };
  const shiftLabel =
    day.shiftStart && day.shiftEnd ? formatShiftLabel(day.shiftStart, day.shiftEnd) : null;
  return { kind: 'work', shiftLabel };
}
