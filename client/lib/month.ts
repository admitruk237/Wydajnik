/** Number of days in a "YYYY-MM" month string. */
export function daysInMonth(month: string): number {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  // Day 0 of next month = last day of this month.
  return new Date(year, mon, 0).getDate();
}

/**
 * Returns true if the given "YYYY-MM-DD" date falls within the last 7 days
 * of its month (inclusive), i.e. dashboard buffer widgets should be shown.
 */
export function isInLastSevenDaysOfMonth(date: string): boolean {
  const [year, mon, day] = date.split('-').map((n) => parseInt(n, 10));
  const total = daysInMonth(`${year}-${String(mon).padStart(2, '0')}`);
  return day > total - 7;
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
