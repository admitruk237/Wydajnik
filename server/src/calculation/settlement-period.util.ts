export interface SettlementPeriodRange {
  startMonth: string;
  endMonth: string;
  months: string[];
  payoutAfter: string;
}

function formatMonth(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function getSettlementPeriodRange(
  month: string,
  periodMonths: number,
): SettlementPeriodRange {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  const firstMonth = Math.floor((mon - 1) / periodMonths) * periodMonths + 1;
  const months = Array.from({ length: periodMonths }, (_, i) =>
    formatMonth(year, firstMonth + i),
  );
  const lastMonth = firstMonth + periodMonths - 1;
  const payoutYear = lastMonth === 12 ? year + 1 : year;
  const payoutMonth = lastMonth === 12 ? 1 : lastMonth + 1;
  return {
    startMonth: months[0],
    endMonth: months[months.length - 1],
    months,
    payoutAfter: `${formatMonth(payoutYear, payoutMonth)}-01`,
  };
}
