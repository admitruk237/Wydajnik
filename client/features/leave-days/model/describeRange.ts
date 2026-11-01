import { formatNumber, formatShortDate } from '@/shared/lib/format';
import type { LeaveRange } from './leaveDays';

type Translate = (key: string, values?: Record<string, string | number>) => string;

const PART_SEPARATOR = ' · ';

function describeDates(range: LeaveRange, locale: string): string {
  const from = formatShortDate(range.from, locale);
  return range.from === range.to ? from : `${from} – ${formatShortDate(range.to, locale)}`;
}

export function describeRange(range: LeaveRange, locale: string, t: Translate): string {
  const parts = [describeDates(range, locale)];
  if (range.partialStart && range.partialEnd) parts.push(`${range.partialStart}–${range.partialEnd}`);
  parts.push(
    range.type === 'sick'
      ? t('daysCount', { days: range.dates.length })
      : t('hoursCount', { hours: formatNumber(range.hours) })
  );
  return parts.join(PART_SEPARATOR);
}
