export interface MonthDateRange {
  start: string;
  end: string;
}

export interface YearMonth {
  year: number;
  monthNumber: number;
}

const MONTH_LENGTH = 'YYYY-MM'.length;
const DATE_LENGTH = 'YYYY-MM-DD'.length;

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function parseYearMonth(monthOrDate: string): YearMonth {
  const [year, monthNumber] = monthOrDate.split('-').map((part) => parseInt(part, 10));
  return { year, monthNumber };
}

export function formatMonth(year: number, monthNumber: number): string {
  return `${year}-${padTwoDigits(monthNumber)}`;
}

export function monthOf(date: string): string {
  return date.slice(0, MONTH_LENGTH);
}

export function currentUtcDate(): string {
  return new Date().toISOString().slice(0, DATE_LENGTH);
}

export function currentUtcMonth(): string {
  return monthOf(currentUtcDate());
}

export function dayBefore(date: string): string {
  const previousDay = new Date(`${date}T00:00:00Z`);
  previousDay.setUTCDate(previousDay.getUTCDate() - 1);
  return previousDay.toISOString().slice(0, DATE_LENGTH);
}

export function monthDateRange(month: string): MonthDateRange {
  const { year, monthNumber } = parseYearMonth(month);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const formattedMonth = formatMonth(year, monthNumber);
  return { start: `${formattedMonth}-01`, end: `${formattedMonth}-${padTwoDigits(lastDay)}` };
}

export function previousMonths(month: string, count: number): string[] {
  const { year, monthNumber } = parseYearMonth(month);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, monthNumber - 2 - index, 1));
    return formatMonth(date.getUTCFullYear(), date.getUTCMonth() + 1);
  });
}
