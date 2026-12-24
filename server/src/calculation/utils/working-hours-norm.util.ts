import { parseYearMonth } from '../../common/utils/month.util';

const OFFICIAL_WORKING_HOURS_NORM: Record<number, Record<number, number>> = {
  2026: { 1: 160, 2: 160, 3: 176, 4: 168, 5: 160, 6: 168, 7: 184, 8: 160, 9: 176, 10: 176, 11: 160, 12: 160 },
};

const AVERAGE_ANNUAL_WORKING_HOURS = 2008;
const MONTHS_PER_YEAR = 12;
const AVERAGE_MONTHLY_HOURS_FALLBACK = AVERAGE_ANNUAL_WORKING_HOURS / MONTHS_PER_YEAR;

export function getWorkingHoursNorm(monthOrDate: string): number {
  const { year, monthNumber } = parseYearMonth(monthOrDate);
  return OFFICIAL_WORKING_HOURS_NORM[year]?.[monthNumber] ?? AVERAGE_MONTHLY_HOURS_FALLBACK;
}
