import type { MonthlySummary } from '@/entities/entry';

export type PayBreakdownKey =
  | 'salary'
  | 'salaryWithoutSickDays'
  | 'salaryWithoutForceMajeure'
  | 'salaryWithoutAbsences'
  | 'akord'
  | 'night'
  | 'overtime'
  | 'customBonuses'
  | 'leaveSupplement'
  | 'sickPay'
  | 'forceMajeurePay'
  | 'dayOffPayout'
  | 'gross'
  | 'net';

export interface PayBreakdownRow {
  key: PayBreakdownKey;
  amount: number;
  isTotal: boolean;
}

function salaryKey(monthly: MonthlySummary): PayBreakdownKey {
  const hasSick = monthly.sickDays > 0;
  const hasForceMajeure = monthly.forceMajeureHours > 0;
  if (hasSick && hasForceMajeure) return 'salaryWithoutAbsences';
  if (hasSick) return 'salaryWithoutSickDays';
  if (hasForceMajeure) return 'salaryWithoutForceMajeure';
  return 'salary';
}

export function buildPayBreakdown(monthly: MonthlySummary): PayBreakdownRow[] {
  const lines: [PayBreakdownKey, number][] = [
    [salaryKey(monthly), monthly.basePay],
    ['akord', monthly.akordBonus],
    ['night', monthly.nightBonus],
    ['overtime', monthly.overtimeBonus],
    ['customBonuses', monthly.customBonusesTotal],
    ['leaveSupplement', monthly.leaveSupplement],
    ['sickPay', monthly.sickPay],
    ['forceMajeurePay', monthly.forceMajeurePay],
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
