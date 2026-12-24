import { describe, expect, it } from 'vitest';
import type { MonthlySummary } from '@/entities/entry';
import { buildPayBreakdown } from './payBreakdown';

function monthly(overrides: Partial<MonthlySummary> = {}): MonthlySummary {
  return {
    basePay: 4680,
    akordBonus: 911,
    nightBonus: 0,
    overtimeBonus: 0,
    customBonusesTotal: 0,
    leaveSupplement: 0,
    sickPay: 0,
    sickDeduction: 0,
    sickDays: 0,
    forceMajeureHours: 0,
    forceMajeurePay: 0,
    dayOffPayoutTotal: 0,
    total: 5591,
    netTotal: 4100,
    ...overrides,
  } as MonthlySummary;
}

describe('buildPayBreakdown', () => {
  it('hides lines that are zero and keeps the totals', () => {
    expect(buildPayBreakdown(monthly()).map((row) => row.key)).toEqual([
      'salary',
      'akord',
      'gross',
      'net',
    ]);
  });

  it('shows sick leave as a reduced salary plus positive sick pay, never a negative line', () => {
    const rows = buildPayBreakdown(
      monthly({ basePay: 4524, sickDays: 1, sickDeduction: 156, sickPay: 120.5 })
    );
    expect(rows.find((row) => row.key === 'salaryWithoutSickDays')?.amount).toBe(4524);
    expect(rows.find((row) => row.key === 'sickPay')?.amount).toBe(120.5);
    expect(rows.every((row) => row.amount >= 0)).toBe(true);
  });

  it('shows leave supplement when present', () => {
    const rows = buildPayBreakdown(monthly({ leaveSupplement: 215.03 }));
    expect(rows.map((row) => row.key)).toContain('leaveSupplement');
  });

  it('adds day-off pay that was marked as received into this month', () => {
    const rows = buildPayBreakdown(monthly({ dayOffPayoutTotal: 504 }));
    expect(rows.find((row) => row.key === 'dayOffPayout')?.amount).toBe(504);
  });

  it('shows force majeure as reduced salary plus half pay', () => {
    const rows = buildPayBreakdown(
      monthly({ basePay: 4457.12, forceMajeureHours: 8, forceMajeurePay: 149.76 })
    );
    expect(rows.map((row) => row.key)).toContain('salaryWithoutForceMajeure');
    expect(rows.find((row) => row.key === 'forceMajeurePay')?.amount).toBe(149.76);
  });

  it('omits net when it is unknown', () => {
    const rows = buildPayBreakdown(monthly({ netTotal: null }));
    expect(rows.map((row) => row.key)).not.toContain('net');
  });
});
