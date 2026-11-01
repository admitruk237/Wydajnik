import { shiftKey, type ScheduleDay, type ScheduleDayType } from '@/entities/schedule';
import { DAYS_IN_WEEK, LAST_WORKING_WEEKDAY_INDEX, SHIFT_TIME_PATTERN } from './constants';

export type ScheduleDraft = Record<string, ScheduleDay>;

export interface ShiftTimes {
  start: string;
  end: string;
}

export type ScheduleBrush =
  | ({ kind: 'shift' } & ShiftTimes)
  | { kind: 'work' }
  | { kind: 'off' }
  | { kind: 'clear' };

export interface DraftChanges {
  upserts: ScheduleDay[];
  deletes: string[];
}

const LEAVE_DAY_TYPES: readonly ScheduleDayType[] = ['vacation', 'childcare', 'sick'];

export function isLeaveDay(day: ScheduleDay | undefined): boolean {
  return day !== undefined && LEAVE_DAY_TYPES.includes(day.dayType);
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

function dayFromBrush(
  date: string,
  brush: Exclude<ScheduleBrush, { kind: 'clear' }>
): ScheduleDay {
  const base = { date, shiftStart: null, shiftEnd: null, leaveHours: null };
  if (brush.kind === 'shift') {
    return { ...base, dayType: 'work', shiftStart: brush.start, shiftEnd: brush.end };
  }
  return { ...base, dayType: brush.kind };
}

export function applyBrush(
  draft: ScheduleDraft,
  dates: string[],
  brush: ScheduleBrush
): ScheduleDraft {
  const next = { ...draft };
  for (const date of dates) {
    if (isLeaveDay(next[date])) continue;
    if (brush.kind === 'clear') delete next[date];
    else next[date] = dayFromBrush(date, brush);
  }
  return next;
}

export function fillWeekdays(
  draft: ScheduleDraft,
  month: string,
  brush: ScheduleBrush
): ScheduleDraft {
  const weekdays = monthDates(month).filter(
    (date) => mondayFirstWeekday(date) <= LAST_WORKING_WEEKDAY_INDEX
  );
  return applyBrush(draft, weekdays, brush);
}

export function clearMonth(draft: ScheduleDraft, month: string): ScheduleDraft {
  return Object.fromEntries(
    Object.entries(draft).filter(([date, day]) => !date.startsWith(`${month}-`) || isLeaveDay(day))
  );
}

export function collectShiftStamps(days: ScheduleDay[]): ShiftTimes[] {
  const counts = new Map<string, { shift: ShiftTimes; count: number }>();
  for (const day of days) {
    if (day.dayType !== 'work' || !day.shiftStart || !day.shiftEnd) continue;
    const key = shiftKey(day.shiftStart, day.shiftEnd);
    const current = counts.get(key);
    counts.set(key, {
      shift: { start: day.shiftStart, end: day.shiftEnd },
      count: (current?.count ?? 0) + 1,
    });
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.shift.start.localeCompare(b.shift.start))
    .map(({ shift }) => shift);
}

export function isValidShiftTimes(shift: ShiftTimes): boolean {
  return (
    SHIFT_TIME_PATTERN.test(shift.start) &&
    SHIFT_TIME_PATTERN.test(shift.end) &&
    shift.start !== shift.end
  );
}

export function isValidShift(day: ScheduleDay, isShiftTimeRequired = true): boolean {
  if (day.dayType !== 'work') return true;
  if (day.shiftStart === null && day.shiftEnd === null) return !isShiftTimeRequired;
  if (day.shiftStart === null || day.shiftEnd === null) return false;
  return isValidShiftTimes({ start: day.shiftStart, end: day.shiftEnd });
}

export function isDraftValid(draft: ScheduleDraft, isShiftTimeRequired = true): boolean {
  return Object.values(draft).every((day) => isValidShift(day, isShiftTimeRequired));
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
