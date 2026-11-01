export function formatCurrency(value: number, currency = 'PLN'): string {
  return `${value.toFixed(2)} ${currency}`;
}

export function formatAmount(value: number): string {
  return value.toFixed(2);
}

export function formatNumber(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '—';
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return rounded.toString();
  // Trim trailing zero from two-decimal values like 155.50 -> 155.5
  return rounded.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
}

export function formatNumberWithUnit(value: number | null, unit: string): string {
  return `${formatNumber(value)} ${unit}`;
}

export function formatHours(value: number): string {
  return value.toFixed(1);
}

export function toDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateStrToTs(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).getTime();
}

export function formatShortDate(dateStr: string, locale: string): string {
  return formatShortDateFromTs(dateStrToTs(dateStr), locale);
}

export function formatFullDate(dateStr: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStrToTs(dateStr)));
}

export function formatShortDateFromTs(timestamp: number, locale: string): string {
  // Recharts can call tooltip/axis formatters with a stale or empty label
  // (e.g. mid-transition when the chart's data just changed) — guard
  // against that producing an Invalid Date instead of a formatted string.
  if (!Number.isFinite(timestamp)) return '';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(
    new Date(timestamp),
  );
}

export function formatAxisDate(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return '';
  const date = new Date(timestamp);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}`;
}

export function splitHoursMinutes(hours: number): { hours: number; minutes: number } {
  const totalMinutes = Math.round(hours * 60);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

export function formatMonthLabel(month: string, locale: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(year, monthNumber - 1, 1),
  );
}

const MONDAY_REFERENCE_DATE = { year: 2024, monthIndex: 0, day: 1 } as const;

export function formatWeekdayShort(mondayFirstIndex: number, locale: string): string {
  const { year, monthIndex, day } = MONDAY_REFERENCE_DATE;
  return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(
    new Date(year, monthIndex, day + mondayFirstIndex),
  );
}
