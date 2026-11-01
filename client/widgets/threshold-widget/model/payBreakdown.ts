import type { MonthlySummary } from '@/entities/entry';

export type PayBreakdownKey =
  | 'salary'
  | 'salaryWithoutSickDays'
  | 'akord'
  | 'night'
  | 'overtime'
  | 'customBonuses'
  | 'leaveSupplement'
  | 'sickPay'
  | 'dayOffPayout'
  | 'gross'
  | 'net';

export interface PayBreakdownRow {
  key: PayBreakdownKey;
  amount: number;
  isTotal: boolean;
}

export function buildPayBreakdown(monthly: MonthlySummary): PayBreakdownRow[] {
  const lines: [PayBreakdownKey, number][] = [
    [monthly.sickDays > 0 ? 'salaryWithoutSickDays' : 'salary', monthly.basePay],
    ['akord', monthly.akordBonus],
    ['night', monthly.nightBonus],
    ['overtime', monthly.overtimeBonus],
    ['customBonuses', monthly.customBonusesTotal],
    ['leaveSupplement', monthly.leaveSupplement],
    ['sickPay', monthly.sickPay],
    ['dayOffPayout', monthly.dayOffPayoutTotal],
  ];
  const rows: PayBreakdownRow[] = lines
    .filter(([, amount]) => amount !== 0)
    .map(([key, amount]) => ({ key, amount, isTotal: false }));
  rows.push({ key: 'gross', amount: monthly.total, isTotal: true });
  if (monthly.netTotal !== null) {
    rows.push({ key: 'net', amount: monthly.netTotal, isTotal: true });
  }
  return rows;
}
