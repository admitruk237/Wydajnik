export function formatCurrency(value: number): string {
  return `${value.toFixed(2)} PLN`;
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

export function formatHours(value: number): string {
  return value.toFixed(1);
}

export function formatShortDate(dateStr: string, locale: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(
    new Date(year, month - 1, day),
  );
}

export function formatAxisDate(dateStr: string): string {
  const [, month, day] = dateStr.split('-');
  return `${day}.${month}`;
}

export function splitHoursMinutes(hours: number): { hours: number; minutes: number } {
  const totalMinutes = Math.round(hours * 60);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}
