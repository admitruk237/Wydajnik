import type { DailyEntryRow } from '@/entities/entry';
import type { ScheduleDay, ScheduleDayType } from '@/entities/schedule';

const MONDAY_FIRST_OFFSET = 6;
const DAYS_IN_WEEK = 7;
const FULL_HOUR_SUFFIX = ':00';

export type LeaveDayType = Extract<ScheduleDayType, 'vacation' | 'childcare' | 'sick'>;

export interface ScheduleColumn {
  date: string;
  dayOfMonth: number;
  mondayFirstWeekday: number;
  dayType: ScheduleDayType | null;
  plannedStart: string | null;
  plannedEnd: string | null;
  leaveHours: number | null;
  hoursWorked: number | null;
  overtimeHours: number;
  isDayOffWork: boolean;
}

export function isLeaveDayType(dayType: ScheduleDayType | null): dayType is LeaveDayType {
  return dayType === 'vacation' || dayType === 'childcare' || dayType === 'sick';
}

function compactTime(time: string): string {
  return time.endsWith(FULL_HOUR_SUFFIX) ? time.slice(0, 2) : time;
}

function compactOptionalTime(time: string | null | undefined): string | null {
  return time ? compactTime(time) : null;
}

function monthDates(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  return Array.from(
    { length: daysInMonth },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
  );
}

function mondayFirstWeekday(date: string): number {
  const [year, monthNumber, day] = date.split('-').map(Number);
  return (new Date(year, monthNumber - 1, day).getDay() + MONDAY_FIRST_OFFSET) % DAYS_IN_WEEK;
}

export function buildScheduleColumns(
  month: string,
  scheduleDays: ScheduleDay[],
  entries: DailyEntryRow[],
): ScheduleColumn[] {
  return monthDates(month).map((date) => {
    const scheduleDay = scheduleDays.find((candidate) => candidate.date === date);
    const entry = entries.find((candidate) => candidate.date === date && candidate.startTime !== null);
    return {
      date,
      dayOfMonth: Number(date.slice(-2)),
      mondayFirstWeekday: mondayFirstWeekday(date),
      dayType: scheduleDay?.dayType ?? null,
      plannedStart: compactOptionalTime(scheduleDay?.shiftStart),
      plannedEnd: compactOptionalTime(scheduleDay?.shiftEnd),
      leaveHours: scheduleDay?.leaveHours ?? null,
      hoursWorked: entry?.hoursWorked ?? null,
      overtimeHours: entry ? entry.overtimeDayHours + entry.overtimeNightHours : 0,
      isDayOffWork: entry?.isDayOffWork ?? false,
    };
  });
}
