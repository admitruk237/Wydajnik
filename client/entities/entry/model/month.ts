/** Number of days in a "YYYY-MM" month string. */
export function daysInMonth(month: string): number {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  // Day 0 of next month = last day of this month.
  return new Date(year, mon, 0).getDate();
}

function isWithinLastDaysOfMonth(date: string, days: number): boolean {
  const [year, mon, day] = date.split('-').map((part) => parseInt(part, 10));
  const total = daysInMonth(`${year}-${String(mon).padStart(2, '0')}`);
  return day > total - days;
}

/**
 * Returns true if the given "YYYY-MM-DD" date falls within the last 7 days
 * of its month (inclusive).
 */
export function isInLastSevenDaysOfMonth(date: string): boolean {
  return isWithinLastDaysOfMonth(date, 7);
}

/**
 * Returns true if the given "YYYY-MM-DD" date falls within the last 3 days
 * of its month (inclusive), i.e. the end-of-month projection widget should
 * be shown.
 */
export function isInLastThreeDaysOfMonth(date: string): boolean {
  return isWithinLastDaysOfMonth(date, 3);
}

/**
 * Counts the remaining days in the month from `date` (inclusive) through
 * month-end, excluding Saturdays (always a day off). Sunday counts as a
 * working day.
 */
export function remainingWorkingDays(date: string): number {
  const [year, mon, day] = date.split('-').map((part) => parseInt(part, 10));
  const total = daysInMonth(`${year}-${String(mon).padStart(2, '0')}`);
  let count = 0;
  for (let d = day; d <= total; d++) {
    const weekday = new Date(year, mon - 1, d).getDay(); // 0=Sun..6=Sat
    if (weekday !== 6) count++;
  }
  return count;
}

/** Formats a Date as "YYYY-MM" using local time. */
export function currentMonthString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/** Shifts a "YYYY-MM" string by `delta` months (can be negative). */
export function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  const date = new Date(year, mon - 1 + delta, 1);
  return currentMonthString(date);
}
