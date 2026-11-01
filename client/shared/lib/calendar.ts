export const DAYS_IN_WEEK = 7;
export const WEEKDAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const;
export const LAST_WORKING_WEEKDAY_INDEX = 4;

const MONDAY_FIRST_OFFSET = 6;

export function monthDates(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  return Array.from(
    { length: daysInMonth },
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
