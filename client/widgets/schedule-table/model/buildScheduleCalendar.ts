import type { DailyEntryRow } from '@/entities/entry';
import { formatShiftLabel, type ScheduleDay } from '@/entities/schedule';
import { mondayFirstWeekday, monthDates } from '@/shared/lib/calendar';

export type ScheduleCellKind = 'work' | 'off' | 'none';

export interface ScheduleCell {
  date: string;
  dayOfMonth: number;
  kind: ScheduleCellKind;
  shiftLabel: string | null;
  isFromEntry: boolean;
  isDayOffWork: boolean;
}

export interface ScheduleCalendar {
  leadingBlanks: number;
  cells: ScheduleCell[];
}

function plannedShiftLabel(day: ScheduleDay | undefined): string | null {
  if (day?.dayType !== 'work' || !day.shiftStart || !day.shiftEnd) return null;
  return formatShiftLabel(day.shiftStart, day.shiftEnd);
}

function entryShiftLabel(entry: DailyEntryRow | undefined): string | null {
  if (!entry?.startTime || !entry.endTime) return null;
  return formatShiftLabel(entry.startTime, entry.endTime);
}

function cellKind(day: ScheduleDay | undefined, entryLabel: string | null): ScheduleCellKind {
  if (day?.dayType === 'off') return 'off';
  if (day?.dayType === 'work' || entryLabel) return 'work';
  return 'none';
}

export function buildScheduleCalendar(
  month: string,
  scheduleDays: ScheduleDay[],
  entries: DailyEntryRow[],
): ScheduleCalendar {
  const dates = monthDates(month);
  const cells = dates.map((date) => {
    const scheduleDay = scheduleDays.find((candidate) => candidate.date === date);
    const entry = entries.find((candidate) => candidate.date === date);
    const planned = plannedShiftLabel(scheduleDay);
    const fromEntry = entryShiftLabel(entry);
    const isDayOff = scheduleDay?.dayType === 'off';
    return {
      date,
      dayOfMonth: Number(date.slice(-2)),
      kind: cellKind(scheduleDay, isDayOff ? null : fromEntry),
      shiftLabel: planned ?? fromEntry,
      isFromEntry: planned === null && fromEntry !== null,
      isDayOffWork: entry?.isDayOffWork ?? false,
    };
  });
  return { leadingBlanks: mondayFirstWeekday(dates[0]), cells };
}
