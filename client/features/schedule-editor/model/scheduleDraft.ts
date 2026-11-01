import type { ScheduleDay, ScheduleDayType } from '@/entities/schedule';
import {
  DAYS_IN_WEEK,
  DEFAULT_LEAVE_HOURS,
  LAST_WORKING_WEEKDAY_INDEX,
  MAX_LEAVE_HOURS,
  SHIFT_TIME_PATTERN,
} from './constants';

export type ScheduleDraft = Record<string, ScheduleDay>;

export type ScheduleMode = ScheduleDayType | 'clear';

export interface ShiftTimes {
  start: string;
  end: string;
}

export interface DraftChanges {
  upserts: ScheduleDay[];
  deletes: string[];
}

export function draftFromDays(days: ScheduleDay[]): ScheduleDraft {
  return Object.fromEntries(days.map((day) => [day.date, day]));
}

export function monthDates(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return Array.from(
    { length: lastDay },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`
  );
}

export function mondayFirstWeekday(date: string): number {
  const [year, monthNumber, day] = date.split('-').map(Number);
  const sundayFirst = new Date(year, monthNumber - 1, day).getDay();
  return (sundayFirst + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;
}

export function buildMonthGrid(month: string): (string | null)[] {
  const dates = monthDates(month);
  const leadingBlanks = Array.from({ length: mondayFirstWeekday(dates[0]) }, () => null);
  return [...leadingBlanks, ...dates];
}

function workDay(date: string, shift: ShiftTimes): ScheduleDay {
  return {
    date,
    dayType: 'work',
    shiftStart: shift.start,
    shiftEnd: shift.end,
    leaveHours: null,
  };
}

function dayWithoutShift(
  date: string,
  dayType: Exclude<ScheduleDayType, 'work'>
): ScheduleDay {
  const hasLeaveHours = dayType === 'vacation' || dayType === 'childcare';
  return {
    date,
    dayType,
    shiftStart: null,
    shiftEnd: null,
    leaveHours: hasLeaveHours ? DEFAULT_LEAVE_HOURS : null,
  };
}

function createDay(date: string, dayType: ScheduleDayType, shift: ShiftTimes): ScheduleDay {
  return dayType === 'work' ? workDay(date, shift) : dayWithoutShift(date, dayType);
}

export function applyMode(
  draft: ScheduleDraft,
  dates: string[],
  mode: ScheduleMode,
  defaultShift: ShiftTimes
): ScheduleDraft {
  const next = { ...draft };
  for (const date of dates) {
    if (mode === 'clear') delete next[date];
    else if (next[date]?.dayType !== mode) {
      next[date] = createDay(date, mode, defaultShift);
    }
  }
  return next;
}

export function fillWeekdays(
  draft: ScheduleDraft,
  month: string,
  defaultShift: ShiftTimes
): ScheduleDraft {
  const next = { ...draft };
  for (const date of monthDates(month)) {
    if (mondayFirstWeekday(date) > LAST_WORKING_WEEKDAY_INDEX) continue;
    if (next[date]?.dayType === 'work') continue;
    next[date] = workDay(date, defaultShift);
  }
  return next;
}

export function clearMonth(draft: ScheduleDraft, month: string): ScheduleDraft {
  return Object.fromEntries(
    Object.entries(draft).filter(([date]) => !date.startsWith(`${month}-`))
  );
}

export function setShiftTime(
  draft: ScheduleDraft,
  date: string,
  field: 'shiftStart' | 'shiftEnd',
  value: string
): ScheduleDraft {
  const current = draft[date];
  if (!current || current.dayType !== 'work') return draft;
  return { ...draft, [date]: { ...current, [field]: value } };
}

export function setLeaveHours(
  draft: ScheduleDraft,
  date: string,
  leaveHours: number | null
): ScheduleDraft {
  const current = draft[date];
  if (!hasLeaveHours(current)) return draft;
  return { ...draft, [date]: { ...current, leaveHours } };
}

export function hasLeaveHours(day: ScheduleDay | undefined): day is ScheduleDay {
  return day?.dayType === 'vacation' || day?.dayType === 'childcare';
}

export function isValidShift(day: ScheduleDay): boolean {
  if (day.dayType === 'off' || day.dayType === 'sick') return true;
  if (day.dayType === 'vacation' || day.dayType === 'childcare') {
    return day.leaveHours !== null && day.leaveHours > 0 && day.leaveHours <= MAX_LEAVE_HOURS;
  }
  if (day.shiftStart === null || day.shiftEnd === null) return false;
  return (
    SHIFT_TIME_PATTERN.test(day.shiftStart) &&
    SHIFT_TIME_PATTERN.test(day.shiftEnd) &&
    day.shiftStart !== day.shiftEnd
  );
}

export function isDraftValid(draft: ScheduleDraft): boolean {
  return Object.values(draft).every(isValidShift);
}

function isSameDay(a: ScheduleDay, b: ScheduleDay): boolean {
  return (
    a.dayType === b.dayType &&
    a.shiftStart === b.shiftStart &&
    a.shiftEnd === b.shiftEnd &&
    a.leaveHours === b.leaveHours
  );
}

export function isDraftEqual(a: ScheduleDraft, b: ScheduleDraft): boolean {
  const aDates = Object.keys(a);
  return (
    aDates.length === Object.keys(b).length &&
    aDates.every((date) => b[date] && isSameDay(a[date], b[date]))
  );
}

export function diffDrafts(initial: ScheduleDraft, current: ScheduleDraft): DraftChanges {
  const upserts = Object.values(current)
    .filter((day) => !initial[day.date] || !isSameDay(initial[day.date], day))
    .sort((a, b) => a.date.localeCompare(b.date));
  const deletes = Object.keys(initial)
    .filter((date) => !current[date])
    .sort();
  return { upserts, deletes };
}
