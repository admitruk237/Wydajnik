import type { MonthlySummary } from '@/entities/entry';

export type PayBreakdownKey =
  | 'salary'
  | 'akord'
  | 'night'
  | 'overtime'
  | 'customBonuses'
  | 'leaveSupplement'
  | 'sickPay'
  | 'sickDeduction'
  | 'gross'
  | 'net';

export interface PayBreakdownRow {
  key: PayBreakdownKey;
  amount: number;
  isTotal: boolean;
}

export function buildPayBreakdown(monthly: MonthlySummary): PayBreakdownRow[] {
  const lines: [PayBreakdownKey, number][] = [
    ['salary', monthly.basePay],
    ['akord', monthly.akordBonus],
    ['night', monthly.nightBonus],
    ['overtime', monthly.overtimeBonus],
    ['customBonuses', monthly.customBonusesTotal],
    ['leaveSupplement', monthly.leaveSupplement],
    ['sickPay', monthly.sickPay],
    ['sickDeduction', -monthly.sickDeduction],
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
