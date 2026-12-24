import { NO_PARTIAL_LEAVE, type PartialLeaveType, type ScheduleDay } from '@/entities/schedule';
import { getShiftDuration } from '@/shared/lib/shiftDuration';
import { isWorkingWeekday } from '@/shared/lib/calendar';
import { MS_PER_DAY } from '@/shared/config/time';
import { DEFAULT_LEAVE_HOURS, MAX_RANGE_GAP_DAYS } from './constants';

export type LeaveType = 'vacation' | 'childcare' | 'sick' | 'force_majeure';

export interface LeaveRange {
  type: LeaveType;
  from: string;
  to: string;
  dates: string[];
  hours: number;
  partialStart: string | null;
  partialEnd: string | null;
}

const LEAVE_TYPES: readonly string[] = ['vacation', 'childcare', 'sick', 'force_majeure'];
const PARTIAL_LEAVE_TYPES: readonly LeaveType[] = ['childcare', 'force_majeure'];

interface LeaveDay extends ScheduleDay {
  dayType: LeaveType;
}

export function canTakeByHours(type: LeaveType): type is PartialLeaveType {
  return PARTIAL_LEAVE_TYPES.includes(type);
}

function isFullDayLeave(day: ScheduleDay): day is LeaveDay {
  return LEAVE_TYPES.includes(day.dayType);
}

function toUtcTime(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function fromUtcTime(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

export function datesBetween(from: string, to: string): string[] {
  if (!from || !to || from > to) return [];
  const dates: string[] = [];
  for (let time = toUtcTime(from); time <= toUtcTime(to); time += MS_PER_DAY) {
    dates.push(fromUtcTime(time));
  }
  return dates;
}

function plannedWorkHours(day: ScheduleDay | undefined): number | null {
  if (day?.dayType !== 'work') return null;
  return getShiftDuration(day.shiftStart, day.shiftEnd)?.totalHours ?? DEFAULT_LEAVE_HOURS;
}

function workdayLeaveHours(date: string, plan: ScheduleDay | undefined): number | null {
  const planned = plannedWorkHours(plan);
  if (planned !== null) return planned;
  if (plan) return null;
  return isWorkingWeekday(date) ? DEFAULT_LEAVE_HOURS : null;
}

export function buildLeaveDays(
  type: LeaveType,
  from: string,
  to: string,
  scheduleDays: ScheduleDay[]
): ScheduleDay[] {
  const planByDate = new Map(scheduleDays.map((day) => [day.date, day]));
  return datesBetween(from, to).flatMap((date): ScheduleDay[] => {
    const base = { date, dayType: type, shiftStart: null, shiftEnd: null, ...NO_PARTIAL_LEAVE };
    if (type === 'sick') return [{ ...base, leaveHours: null }];
    const hours = workdayLeaveHours(date, planByDate.get(date));
    return hours === null ? [] : [{ ...base, leaveHours: hours }];
  });
}

export function buildPartialLeaveDay(
  type: PartialLeaveType,
  date: string,
  start: string,
  end: string,
  plan: ScheduleDay | undefined
): ScheduleDay | null {
  const duration = getShiftDuration(start, end);
  if (!date || !duration) return null;
  const workDay =
    plan?.dayType === 'work'
      ? plan
      : { date, dayType: 'work' as const, shiftStart: null, shiftEnd: null };
  return {
    ...workDay,
    leaveHours: duration.totalHours,
    partialLeaveType: type,
    partialLeaveStart: start,
    partialLeaveEnd: end,
  };
}

export function withoutPartialLeave(day: ScheduleDay): ScheduleDay {
  return { ...day, leaveHours: null, ...NO_PARTIAL_LEAVE };
}

function partialRange(day: ScheduleDay): LeaveRange | null {
  if (day.dayType !== 'work' || !day.partialLeaveType) return null;
  return {
    type: day.partialLeaveType,
    from: day.date,
    to: day.date,
    dates: [day.date],
    hours: day.leaveHours ?? 0,
    partialStart: day.partialLeaveStart,
    partialEnd: day.partialLeaveEnd,
  };
}

export function groupLeaveRanges(days: ScheduleDay[]): LeaveRange[] {
  const fullDays = days.filter(isFullDayLeave).sort((a, b) => a.date.localeCompare(b.date));
  const ranges: LeaveRange[] = [];
  for (const day of fullDays) {
    const last = ranges[ranges.length - 1];
    const isContinuation =
      last?.type === day.dayType &&
      toUtcTime(day.date) - toUtcTime(last.to) <= MS_PER_DAY * MAX_RANGE_GAP_DAYS;
    if (isContinuation) {
      last.to = day.date;
      last.dates.push(day.date);
      last.hours += day.leaveHours ?? 0;
    } else {
      ranges.push({
        type: day.dayType,
        from: day.date,
        to: day.date,
        dates: [day.date],
        hours: day.leaveHours ?? 0,
        partialStart: null,
        partialEnd: null,
      });
    }
  }
  const partialRanges = days
    .map(partialRange)
    .filter((range): range is LeaveRange => range !== null);
  return [...ranges, ...partialRanges].sort((a, b) => a.from.localeCompare(b.from));
}
