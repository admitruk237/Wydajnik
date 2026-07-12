import { CalculationService } from './calculation.service';
import { CalcSettings } from './calculation.types';

const thresholds = [
  { level: 1, minValue: 0, maxValue: 99.99, rate: 25 },
  { level: 2, minValue: 100, maxValue: 145.99, rate: 28 },
  { level: 3, minValue: 146, maxValue: 155.99, rate: 30 },
  { level: 4, minValue: 156, maxValue: 999, rate: 33 },
];

const perHour: CalcSettings = {
  paymentType: 'per_hour',
  nightBonusEnabled: true,
  nightBonusRate: 5,
  housingBonusEnabled: true,
  housingBonusAmount: 20,
  thresholds,
};

describe('CalculationService.findThreshold', () => {
  const svc = new CalculationService();

  it('finds the containing threshold', () => {
    expect(svc.findThreshold(155.55, thresholds)?.level).toBe(3);
  });

  it('clamps to highest when above all', () => {
    expect(svc.findThreshold(5000, thresholds)?.level).toBe(4);
  });

  it('returns null when below the lowest min', () => {
    const high = [{ level: 2, minValue: 100, maxValue: 200, rate: 28 }];
    expect(svc.findThreshold(50, high)).toBeNull();
  });
});

describe('CalculationService.calculateDaily', () => {
  const svc = new CalculationService();

  it('computes productivity, threshold, and per-hour earnings with bonuses', () => {
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, nightHours: 2 },
      perHour,
    );
    expect(r.productivity).toBeCloseTo(155.555, 2);
    expect(r.threshold?.level).toBe(3);
    expect(r.basePay).toBeCloseTo(270); // 30 * 9
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(20); // account-level toggle, no per-day flag
    expect(r.total).toBeCloseTo(300);
  });

  it('returns null productivity when hours are zero', () => {
    const r = svc.calculateDaily(
      { totalValue: 100, hoursWorked: 0, nightHours: 0 },
      perHour,
    );
    expect(r.productivity).toBeNull();
    expect(r.threshold).toBeNull();
    expect(r.total).toBe(0);
  });

  it('pays per package when paymentType is per_package', () => {
    const perPackage: CalcSettings = { ...perHour, paymentType: 'per_package' };
    const r = svc.calculateDaily(
      { totalValue: 1000, hoursWorked: 8, nightHours: 0 },
      perPackage,
    );
    // 1000/8 = 125 -> level 2 (rate 28)
    expect(r.threshold?.level).toBe(2);
    expect(r.basePay).toBeCloseTo(28000); // 28 * 1000 packages
  });

  it('pays no housing bonus when the account-level toggle is off', () => {
    const noHousing: CalcSettings = { ...perHour, housingBonusEnabled: false };
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, nightHours: 2 },
      noHousing,
    );
    expect(r.housingBonus).toBe(0);
  });
});

describe('CalculationService.calculateMonthly', () => {
  const svc = new CalculationService();

  it('recalculates from scratch using combined totals + summed bonuses', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 2 },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0 },
    ];
    const r = svc.calculateMonthly(entries, perHour);
    // totals: value 3000, hours 18 -> productivity 166.67 -> level 4 rate 33
    expect(r.totalValue).toBe(3000);
    expect(r.totalHours).toBe(18);
    expect(r.productivity).toBeCloseTo(166.67, 1);
    expect(r.threshold?.level).toBe(4);
    expect(r.basePay).toBeCloseTo(594); // 33 * 18
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(40); // both days count now (2 * 20)
    expect(r.total).toBeCloseTo(644);
  });

  it('handles an empty month', () => {
    const r = svc.calculateMonthly([], perHour);
    expect(r.total).toBe(0);
    expect(r.threshold).toBeNull();
    expect(r.productivity).toBeNull();
  });
});

describe('CalculationService.calculateWidgets', () => {
  const svc = new CalculationService();

  it('computes buffer to current, productivity, and paymentType with no next threshold at the top bracket', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 0 },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0 },
    ];
    const w = svc.calculateWidgets(entries, perHour);
    // productivity 166.67, current level 4 (min 156, top bracket) -> no next
    expect(w.currentThreshold?.level).toBe(4);
    expect(w.nextThreshold).toBeNull();
    expect(w.productivity).toBeCloseTo(166.67, 1);
    expect(w.paymentType).toBe('per_hour');
    expect(w.avgDailyHours).toBeCloseTo(9);
    // buffer = 3000 - 156*18 = 3000 - 2808 = 192
    expect(w.pointsBuffer).toBeCloseTo(192);
    expect(w.pointsBufferPerHour).toBeCloseTo(10.67, 1);
    expect(w.pointsToNext).toBeNull();
  });

  it('returns the next threshold when below the top bracket', () => {
    const entries = [{ totalValue: 1200, hoursWorked: 10, nightHours: 0 }];
    const w = svc.calculateWidgets(entries, perHour);
    // productivity 120 -> level 2 (100-145.99, rate 28); next = level 3 (min 146)
    expect(w.currentThreshold?.level).toBe(2);
    expect(w.productivity).toBeCloseTo(120);
    expect(w.nextThreshold?.level).toBe(3);
    expect(w.nextThreshold?.minValue).toBe(146);
    // pointsToNext = 146*10 - 1200 = 260
    expect(w.pointsToNext).toBeCloseTo(260);
  });

  it('still returns paymentType and nulls when there are no hours worked', () => {
    const w = svc.calculateWidgets([], perHour);
    expect(w.currentThreshold).toBeNull();
    expect(w.nextThreshold).toBeNull();
    expect(w.productivity).toBeNull();
    expect(w.paymentType).toBe('per_hour');
    expect(w.avgDailyHours).toBeNull();
    expect(w.pointsBuffer).toBeNull();
    expect(w.pointsToNext).toBeNull();
  });
});
