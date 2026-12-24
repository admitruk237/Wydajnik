import { formatMonth, parseYearMonth } from '../../common/utils/month.util';

const MONTHS_PER_YEAR = 12;

export interface SettlementPeriodRange {
  startMonth: string;
  endMonth: string;
  months: string[];
  payoutAfter: string;
}

export function getSettlementPeriodRange(month: string, periodMonths: number): SettlementPeriodRange {
  const { year, monthNumber } = parseYearMonth(month);
  const firstMonth = Math.floor((monthNumber - 1) / periodMonths) * periodMonths + 1;
  const lastMonth = firstMonth + periodMonths - 1;
  const months = Array.from({ length: periodMonths }, (_, index) => formatMonth(year, firstMonth + index));
  const payoutMonth = lastMonth === MONTHS_PER_YEAR ? formatMonth(year + 1, 1) : formatMonth(year, lastMonth + 1);
  return {
    startMonth: months[0],
    endMonth: months[months.length - 1],
    months,
    payoutAfter: `${payoutMonth}-01`,
  };
}
