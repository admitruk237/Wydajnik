import { calculateNetSalary } from './net-salary.util';

describe('calculateNetSalary', () => {
  it('applies ZUS, health insurance, and PIT for a standard employee', () => {
    // gross 6500: zus=891.15, healthBase=5608.85, health=504.7965,
    // pitBase=5358.85, pit=max(0,5358.85*0.12-300)=343.062
    // net = 6500 - 891.15 - 504.7965 - 343 = 4761.05 (PIT rounded to full zł)
    const net = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: false, elevatedTaxCosts: false });
    expect(net).toBeCloseTo(4761.05, 1);
  });

  it('pays zero PIT when isUnder26 is true', () => {
    // gross 6500: zus=891.15, healthBase=5608.85, health=504.7965, pit=0
    // net = 6500 - 891.15 - 504.7965 = 5104.05
    const net = calculateNetSalary(6500, { isUnder26: true, ppkEnabled: false, elevatedTaxCosts: false });
    expect(net).toBeCloseTo(5104.05, 1);
  });

  it('deducts an additional 2% when ppkEnabled is true', () => {
    const withoutPpk = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: false, elevatedTaxCosts: false });
    const withPpk = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: true, elevatedTaxCosts: false });
    expect(withoutPpk - withPpk).toBeCloseTo(6500 * 0.02, 2);
  });

  it('never returns negative PIT for a low gross salary', () => {
    // gross 1000: pitBase = 1000 - 137.1 - 250 = 612.9; 612.9*0.12=73.548 < 300
    // -> pit clamped to 0, not negative
    const net = calculateNetSalary(1000, { isUnder26: false, ppkEnabled: false, elevatedTaxCosts: false });
    const zus = 1000 * 0.1371;
    const health = (1000 - zus) * 0.09;
    expect(net).toBeCloseTo(1000 - zus - health, 2); // no PIT subtracted
  });

  it('matches a real September 2026 payslip with elevated tax costs', () => {
    const net = calculateNetSalary(6783.85, {
      isUnder26: false,
      ppkEnabled: false,
      elevatedTaxCosts: true,
    });
    expect(Math.abs(net - 4960.95)).toBeLessThanOrEqual(0.02);
  });

  it('uses the standard 250 zł cost by default', () => {
    const standard = calculateNetSalary(6783.85, {
      isUnder26: false,
      ppkEnabled: false,
      elevatedTaxCosts: false,
    });
    const elevated = calculateNetSalary(6783.85, {
      isUnder26: false,
      ppkEnabled: false,
      elevatedTaxCosts: true,
    });
    expect(standard).toBeCloseTo(4954.94, 2);
    expect(elevated - standard).toBeCloseTo(6, 2);
  });

  it('pays zero PIT for under 26 even with elevated tax costs', () => {
    const net = calculateNetSalary(6783.85, {
      isUnder26: true,
      ppkEnabled: false,
      elevatedTaxCosts: true,
    });
    expect(net).toBeCloseTo(6783.85 - 930.06 - 526.84, 1);
  });

  it('returns 0 for 0 gross', () => {
    expect(calculateNetSalary(0, { isUnder26: false, ppkEnabled: false, elevatedTaxCosts: false })).toBe(0);
  });

  it('does not charge social insurance on sick pay', () => {
    const options = { isUnder26: false, ppkEnabled: false, elevatedTaxCosts: false };
    const withSickPayAsSalary = calculateNetSalary(5000, options);
    const withSickPayExempt = calculateNetSalary(5000, options, 1000);
    expect(withSickPayExempt).toBeGreaterThan(withSickPayAsSalary);
    expect(withSickPayExempt - withSickPayAsSalary).toBeCloseTo(1000 * 0.1371 * (1 - 0.09 - 0.12), 0);
  });
});
