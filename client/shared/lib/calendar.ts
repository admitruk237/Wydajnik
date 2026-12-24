const DAYS_IN_WEEK = 7;
export const WEEKDAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const;
const LAST_WORKING_WEEKDAY_INDEX = 4;

const MONDAY_FIRST_OFFSET = 6;
const MONTH_STRING_LENGTH = 'YYYY-MM'.length;

export function monthOf(date: string): string {
  return date.slice(0, MONTH_STRING_LENGTH);
}

export function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber, 0).getDate();
}

export function monthDates(month: string): string[] {
  return Array.from(
    { length: daysInMonth(month) },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`
  );
}

export function mondayFirstWeekday(date: string): number {
  const [year, monthNumber, day] = date.split('-').map(Number);
  return (new Date(year, monthNumber - 1, day).getDay() + MONDAY_FIRST_OFFSET) % DAYS_IN_WEEK;
}

export function isWorkingWeekday(date: string): boolean {
  return mondayFirstWeekday(date) <= LAST_WORKING_WEEKDAY_INDEX;
}
