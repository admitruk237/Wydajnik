import { calculateNetSalary } from './net-salary.util';

describe('calculateNetSalary', () => {
  it('applies ZUS, health insurance, and PIT for a standard employee', () => {
    // gross 6500: zus=891.15, healthBase=5608.85, health=504.7965,
    // pitBase=5358.85, pit=max(0,5358.85*0.12-300)=343.062
    // net = 6500 - 891.15 - 504.7965 - 343.062 = 4760.99 (rounded)
    const net = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: false });
    expect(net).toBeCloseTo(4760.99, 1);
  });

  it('pays zero PIT when isUnder26 is true', () => {
    // gross 6500: zus=891.15, healthBase=5608.85, health=504.7965, pit=0
    // net = 6500 - 891.15 - 504.7965 = 5104.05
    const net = calculateNetSalary(6500, { isUnder26: true, ppkEnabled: false });
    expect(net).toBeCloseTo(5104.05, 1);
  });

  it('deducts an additional 2% when ppkEnabled is true', () => {
    const withoutPpk = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: false });
    const withPpk = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: true });
    expect(withoutPpk - withPpk).toBeCloseTo(6500 * 0.02, 2);
  });

  it('never returns negative PIT for a low gross salary', () => {
    // gross 1000: pitBase = 1000 - 137.1 - 250 = 612.9; 612.9*0.12=73.548 < 300
    // -> pit clamped to 0, not negative
    const net = calculateNetSalary(1000, { isUnder26: false, ppkEnabled: false });
    const zus = 1000 * 0.1371;
    const health = (1000 - zus) * 0.09;
    expect(net).toBeCloseTo(1000 - zus - health, 2); // no PIT subtracted
  });

  it('returns 0 for 0 gross', () => {
    expect(calculateNetSalary(0, { isUnder26: false, ppkEnabled: false })).toBe(0);
  });
});
