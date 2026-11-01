import { NO_PARTIAL_LEAVE, shiftKey, type ScheduleDay, type ScheduleDayType } from '@/entities/schedule';
import { TIME_PATTERN } from '@/shared/config/time';
import { isWorkingWeekday, mondayFirstWeekday, monthDates } from '@/shared/lib/calendar';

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

const LEAVE_DAY_TYPES: readonly ScheduleDayType[] = ['vacation', 'childcare', 'sick', 'force_majeure'];

export function isLeaveDay(day: ScheduleDay | undefined): boolean {
  return day !== undefined && LEAVE_DAY_TYPES.includes(day.dayType);
}

export function draftFromDays(days: ScheduleDay[]): ScheduleDraft {
  return Object.fromEntries(days.map((day) => [day.date, day]));
}

export function buildMonthGrid(month: string): (string | null)[] {
  const dates = monthDates(month);
  const leadingBlanks = Array.from({ length: mondayFirstWeekday(dates[0]) }, () => null);
  return [...leadingBlanks, ...dates];
}

function keptPartialLeave(
  existing: ScheduleDay | undefined,
  brush: Exclude<ScheduleBrush, { kind: 'clear' }>
): Pick<ScheduleDay, 'leaveHours' | 'partialLeaveType' | 'partialLeaveStart' | 'partialLeaveEnd'> {
  const keepsWorkDay = brush.kind === 'shift' || brush.kind === 'work';
  if (keepsWorkDay && existing?.dayType === 'work' && existing.partialLeaveType) {
    return {
      leaveHours: existing.leaveHours,
      partialLeaveType: existing.partialLeaveType,
      partialLeaveStart: existing.partialLeaveStart,
      partialLeaveEnd: existing.partialLeaveEnd,
    };
  }
  return { leaveHours: null, ...NO_PARTIAL_LEAVE };
}

function dayFromBrush(
  date: string,
  brush: Exclude<ScheduleBrush, { kind: 'clear' }>,
  existing: ScheduleDay | undefined
): ScheduleDay {
  const base = { date, shiftStart: null, shiftEnd: null, ...keptPartialLeave(existing, brush) };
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
    else next[date] = dayFromBrush(date, brush, next[date]);
  }
  return next;
}

export function fillWeekdays(
  draft: ScheduleDraft,
  month: string,
  brush: ScheduleBrush
): ScheduleDraft {
  const weekdays = monthDates(month).filter(isWorkingWeekday);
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
    TIME_PATTERN.test(shift.start) &&
    TIME_PATTERN.test(shift.end) &&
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
    a.leaveHours === b.leaveHours &&
    a.partialLeaveType === b.partialLeaveType &&
    a.partialLeaveStart === b.partialLeaveStart &&
    a.partialLeaveEnd === b.partialLeaveEnd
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
