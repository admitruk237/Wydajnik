import { CalculationService } from './calculation.service';
import type { CalcSettings } from '../types/calculation.types';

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

describe('CalculationService zlecenie day-off handling', () => {
  const svc = new CalculationService();

  it('sums day-off hours but never pays a day-off supplement', () => {
    const monthly = svc.calculateMonthly(
      [
        { totalValue: 1400, hoursWorked: 9, managerialHours: 0, nightHours: 0, dayOffHours: 9 },
        { totalValue: 1400, hoursWorked: 9, managerialHours: 0, nightHours: 0, dayOffHours: 0 },
      ],
      perHour,
    );
    expect(monthly.totalDayOffHours).toBe(9);
    expect(monthly.dayOffWorkPay).toBe(0);
    expect(monthly.settlementPeriod).toBeNull();
  });
});

describe('CalculationService.calculateDaily', () => {
  const svc = new CalculationService();

  it('computes productivity, threshold, and per-hour earnings with bonuses', () => {
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, managerialHours: 0, nightHours: 2, dayOffHours: 0 },
      perHour,
      null,
    );
    expect(r.productivity).toBeCloseTo(155.555, 2);
    expect(r.threshold?.level).toBe(3);
    expect(r.basePay).toBeCloseTo(270);
    expect(r.nightBonus).toBeCloseTo(10);
    expect(r.housingBonus).toBeCloseTo(180);
    expect(r.total).toBeCloseTo(460);
  });

  it('returns null productivity when hours are zero', () => {
    const r = svc.calculateDaily(
      { totalValue: 100, hoursWorked: 0, managerialHours: 0, nightHours: 0, dayOffHours: 0 },
      perHour,
      null,
    );
    expect(r.productivity).toBeNull();
    expect(r.threshold).toBeNull();
    expect(r.total).toBe(0);
  });

  it('pays per package when paymentType is per_package', () => {
    const perPackage: CalcSettings = { ...perHour, paymentType: 'per_package' };
    const r = svc.calculateDaily(
      { totalValue: 1000, hoursWorked: 8, managerialHours: 0, nightHours: 0, dayOffHours: 0 },
      perPackage,
      null,
    );
    expect(r.threshold?.level).toBe(2);
    expect(r.basePay).toBeCloseTo(28000);
  });

  it('pays no housing bonus when the account-level toggle is off', () => {
    const noHousing: CalcSettings = { ...perHour, housingBonusEnabled: false };
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, managerialHours: 0, nightHours: 2, dayOffHours: 0 },
      noHousing,
      null,
    );
    expect(r.housingBonus).toBe(0);
  });
});

describe('CalculationService.calculateMonthly', () => {
  const svc = new CalculationService();

  it('recalculates from scratch using combined totals + summed bonuses', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, managerialHours: 0, nightHours: 2, dayOffHours: 0 },
      { totalValue: 1600, hoursWorked: 9, managerialHours: 0, nightHours: 0, dayOffHours: 0 },
    ];
    const r = svc.calculateMonthly(entries, perHour);
    expect(r.totalValue).toBe(3000);
    expect(r.totalHours).toBe(18);
    expect(r.productivity).toBeCloseTo(166.67, 1);
    expect(r.threshold?.level).toBe(4);
    expect(r.basePay).toBeCloseTo(594);
    expect(r.nightBonus).toBeCloseTo(10);
    expect(r.housingBonus).toBeCloseTo(360);
    expect(r.total).toBeCloseTo(964);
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
      { totalValue: 1400, hoursWorked: 9, managerialHours: 0, nightHours: 0, dayOffHours: 0 },
      { totalValue: 1600, hoursWorked: 9, managerialHours: 0, nightHours: 0, dayOffHours: 0 },
    ];
    const w = svc.calculateWidgets(entries, perHour);
    expect(w.currentThreshold?.level).toBe(4);
    expect(w.nextThreshold).toBeNull();
    expect(w.productivity).toBeCloseTo(166.67, 1);
    expect(w.paymentType).toBe('per_hour');
    expect(w.avgDailyHours).toBeCloseTo(9);
    expect(w.pointsBuffer).toBeCloseTo(192);
    expect(w.pointsBufferPerHour).toBeCloseTo(10.67, 1);
    expect(w.pointsToNext).toBeNull();
  });

  it('returns the next threshold when below the top bracket', () => {
    const entries = [{ totalValue: 1200, hoursWorked: 10, managerialHours: 0, nightHours: 0, dayOffHours: 0 }];
    const w = svc.calculateWidgets(entries, perHour);
    expect(w.currentThreshold?.level).toBe(2);
    expect(w.productivity).toBeCloseTo(120);
    expect(w.nextThreshold?.level).toBe(3);
    expect(w.nextThreshold?.minValue).toBe(146);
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

describe('CalculationService with managerial hours', () => {
  const service = new CalculationService();
  const lowThreshold = { level: 1, minValue: 100, maxValue: 149.99, rate: 25 };
  const highThreshold = { level: 2, minValue: 150, maxValue: 999, rate: 30 };
  const settings: CalcSettings = {
    paymentType: 'per_hour',
    nightBonusEnabled: false,
    nightBonusRate: 0,
    housingBonusEnabled: true,
    housingBonusAmount: 2,
    thresholds: [lowThreshold, highThreshold],
  };
  const shift = { totalValue: 1050, hoursWorked: 8, managerialHours: 1, nightHours: 0, dayOffHours: 0 };
  const managerialShift = { ...shift, totalValue: 0, managerialHours: 8 };

  it('leaves them out of productivity but still pays them', () => {
    const daily = service.calculateDaily(shift, settings, null);
    expect(daily).toMatchObject({ productivity: 150, threshold: highThreshold, basePay: 240, housingBonus: 16 });
  });

  it('leaves them out of the monthly productivity and reports their total', () => {
    const monthly = service.calculateMonthly([shift, managerialShift], settings);
    expect(monthly).toMatchObject({ productivity: 150, totalHours: 16, totalManagerialHours: 9, basePay: 480 });
  });

  it('counts the threshold buffer over productive hours only', () => {
    const widgets = service.calculateWidgets([{ ...shift, totalValue: 910 }], settings);
    expect(widgets).toMatchObject({ productivity: 130, pointsBuffer: 210, pointsToNext: 140 });
  });

  it('pays a fully managerial day at the given threshold without a productivity', () => {
    const daily = service.calculateDaily(managerialShift, settings, highThreshold);
    expect(daily).toMatchObject({ productivity: null, threshold: null, basePay: 240 });
  });
});
