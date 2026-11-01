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

  it('shows the sick deduction as a negative amount', () => {
    const rows = buildPayBreakdown(monthly({ sickDeduction: 156, sickPay: 120.5 }));
    expect(rows.find((row) => row.key === 'sickDeduction')?.amount).toBe(-156);
    expect(rows.find((row) => row.key === 'sickPay')?.amount).toBe(120.5);
  });

  it('shows leave supplement when present', () => {
    const rows = buildPayBreakdown(monthly({ leaveSupplement: 215.03 }));
    expect(rows.map((row) => row.key)).toContain('leaveSupplement');
  });

  it('omits net when it is unknown', () => {
    const rows = buildPayBreakdown(monthly({ netTotal: null }));
    expect(rows.map((row) => row.key)).not.toContain('net');
  });
});
