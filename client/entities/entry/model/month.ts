import { daysInMonth, monthOf } from '@/shared/lib/calendar';
import { toDateStr } from '@/shared/lib/format';

const MONTH_CLOSING_DAYS = 3;
const NON_WORKING_WEEKDAY = 6;

function parseDate(date: string): { year: number; monthIndex: number; day: number } {
  const [year, month, day] = date.split('-').map(Number);
  return { year, monthIndex: month - 1, day };
}

export function isInLastThreeDaysOfMonth(date: string): boolean {
  return parseDate(date).day > daysInMonth(monthOf(date)) - MONTH_CLOSING_DAYS;
}

export function remainingWorkingDays(date: string): number {
  const { year, monthIndex, day } = parseDate(date);
  const daysLeft = daysInMonth(monthOf(date)) - day + 1;
  return Array.from({ length: daysLeft }, (_, offset) =>
    new Date(year, monthIndex, day + offset).getDay()
  ).filter((weekday) => weekday !== NON_WORKING_WEEKDAY).length;
}

export function currentMonthString(date: Date): string {
  return monthOf(toDateStr(date));
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return currentMonthString(new Date(year, monthNumber - 1 + delta, 1));
}
