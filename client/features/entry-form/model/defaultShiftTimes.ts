import type { DailyEntryRow } from '@/entities/entry';
import type { ScheduleDay } from '@/entities/schedule';

export interface ShiftTimes {
  startTime: string;
  endTime: string;
}

export const EMPTY_SHIFT_TIMES: ShiftTimes = { startTime: '', endTime: '' };

interface Params {
  date: string;
  scheduleDays: ScheduleDay[] | undefined;
  entryDays: DailyEntryRow[] | undefined;
}

function scheduledShiftTimes(
  date: string,
  scheduleDays: ScheduleDay[] | undefined
): ShiftTimes | null {
  const scheduled = scheduleDays?.find((day) => day.date === date);
  if (scheduled?.dayType !== 'work' || !scheduled.shiftStart || !scheduled.shiftEnd) return null;
  return { startTime: scheduled.shiftStart, endTime: scheduled.shiftEnd };
}

function mostRecentEntryTimes(
  date: string,
  entryDays: DailyEntryRow[] | undefined
): ShiftTimes | null {
  const latest = (entryDays ?? [])
    .filter((day) => day.date !== date && day.startTime && day.endTime)
    .reduce<DailyEntryRow | null>(
      (best, day) => (best === null || day.date > best.date ? day : best),
      null
    );
  if (!latest?.startTime || !latest.endTime) return null;
  return { startTime: latest.startTime, endTime: latest.endTime };
}

export function resolveDefaultShiftTimes({ date, scheduleDays, entryDays }: Params): ShiftTimes {
  return (
    scheduledShiftTimes(date, scheduleDays) ??
    mostRecentEntryTimes(date, entryDays) ??
    EMPTY_SHIFT_TIMES
  );
}

export function shouldReplaceShiftTime(current: string, lastAutoFilled: string): boolean {
  return current === '' || current === lastAutoFilled;
}
