import type { ScheduleDay } from '@/entities/schedule';
import {
  DAYS_IN_WEEK,
  DEFAULT_LEAVE_HOURS,
  LAST_WORKING_WEEKDAY_INDEX,
  MAX_RANGE_GAP_DAYS,
  MONDAY_FIRST_OFFSET,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  MS_PER_DAY,
} from './constants';

export type LeaveType = 'vacation' | 'childcare' | 'sick';

export interface LeaveRange {
  type: LeaveType;
  from: string;
  to: string;
  dates: string[];
  hours: number;
}

const LEAVE_TYPES: readonly string[] = ['vacation', 'childcare', 'sick'];

interface LeaveDay extends ScheduleDay {
  dayType: LeaveType;
}

function isLeaveDay(day: ScheduleDay): day is LeaveDay {
  return LEAVE_TYPES.includes(day.dayType);
}

function toUtcTime(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function fromUtcTime(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

function mondayFirstWeekday(date: string): number {
  return (new Date(toUtcTime(date)).getUTCDay() + MONDAY_FIRST_OFFSET) % DAYS_IN_WEEK;
}

function shiftHours(start: string, end: string): number {
  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * MINUTES_PER_HOUR + minutes;
  };
  const minutes = (toMinutes(end) - toMinutes(start) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return minutes / MINUTES_PER_HOUR;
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
  if (!day.shiftStart || !day.shiftEnd) return DEFAULT_LEAVE_HOURS;
  return shiftHours(day.shiftStart, day.shiftEnd);
}

function workdayLeaveHours(date: string, plan: ScheduleDay | undefined): number | null {
  const planned = plannedWorkHours(plan);
  if (planned !== null) return planned;
  if (plan) return null;
  return mondayFirstWeekday(date) <= LAST_WORKING_WEEKDAY_INDEX ? DEFAULT_LEAVE_HOURS : null;
}

export function buildLeaveDays(
  type: LeaveType,
  from: string,
  to: string,
  scheduleDays: ScheduleDay[]
): ScheduleDay[] {
  const planByDate = new Map(scheduleDays.map((day) => [day.date, day]));
  return datesBetween(from, to).flatMap((date): ScheduleDay[] => {
    const base = { date, dayType: type, shiftStart: null, shiftEnd: null };
    if (type === 'sick') return [{ ...base, leaveHours: null }];
    const hours = workdayLeaveHours(date, planByDate.get(date));
    return hours === null ? [] : [{ ...base, leaveHours: hours }];
  });
}

export function groupLeaveRanges(days: ScheduleDay[]): LeaveRange[] {
  const leaveDays = days.filter(isLeaveDay).sort((a, b) => a.date.localeCompare(b.date));
  const ranges: LeaveRange[] = [];
  for (const day of leaveDays) {
    const type = day.dayType;
    const last = ranges[ranges.length - 1];
    const isContinuation =
      last?.type === type &&
      toUtcTime(day.date) - toUtcTime(last.to) <= MS_PER_DAY * MAX_RANGE_GAP_DAYS;
    if (isContinuation) {
      last.to = day.date;
      last.dates.push(day.date);
      last.hours += day.leaveHours ?? 0;
    } else {
      ranges.push({ type, from: day.date, to: day.date, dates: [day.date], hours: day.leaveHours ?? 0 });
    }
  }
  return ranges;
}
