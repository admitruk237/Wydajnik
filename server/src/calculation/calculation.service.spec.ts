import { CalculationService } from './calculation.service';
import {
  CalcSettings,
  ContractCalcSettings,
  ContractDailyInput,
} from './calculation.types';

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

describe('CalculationService zlecenie day-off handling', () => {
  const svc = new CalculationService();

  it('sums day-off hours but never pays a day-off supplement', () => {
    const monthly = svc.calculateMonthly(
      [
        { totalValue: 1400, hoursWorked: 9, nightHours: 0, dayOffHours: 9 },
        { totalValue: 1400, hoursWorked: 9, nightHours: 0, dayOffHours: 0 },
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
      { totalValue: 1400, hoursWorked: 9, nightHours: 2, dayOffHours: 0 },
      perHour,
    );
    expect(r.productivity).toBeCloseTo(155.555, 2);
    expect(r.threshold?.level).toBe(3);
    expect(r.basePay).toBeCloseTo(270); // 30 * 9
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(180); // 20 * 9 hours worked
    expect(r.total).toBeCloseTo(460);
  });

  it('returns null productivity when hours are zero', () => {
    const r = svc.calculateDaily(
      { totalValue: 100, hoursWorked: 0, nightHours: 0, dayOffHours: 0 },
      perHour,
    );
    expect(r.productivity).toBeNull();
    expect(r.threshold).toBeNull();
    expect(r.total).toBe(0);
  });

  it('pays per package when paymentType is per_package', () => {
    const perPackage: CalcSettings = { ...perHour, paymentType: 'per_package' };
    const r = svc.calculateDaily(
      { totalValue: 1000, hoursWorked: 8, nightHours: 0, dayOffHours: 0 },
      perPackage,
    );
    // 1000/8 = 125 -> level 2 (rate 28)
    expect(r.threshold?.level).toBe(2);
    expect(r.basePay).toBeCloseTo(28000); // 28 * 1000 packages
  });

  it('pays no housing bonus when the account-level toggle is off', () => {
    const noHousing: CalcSettings = { ...perHour, housingBonusEnabled: false };
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, nightHours: 2, dayOffHours: 0 },
      noHousing,
    );
    expect(r.housingBonus).toBe(0);
  });
});

describe('CalculationService.calculateMonthly', () => {
  const svc = new CalculationService();

  it('recalculates from scratch using combined totals + summed bonuses', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 2, dayOffHours: 0 },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0, dayOffHours: 0 },
    ];
    const r = svc.calculateMonthly(entries, perHour);
    // totals: value 3000, hours 18 -> productivity 166.67 -> level 4 rate 33
    expect(r.totalValue).toBe(3000);
    expect(r.totalHours).toBe(18);
    expect(r.productivity).toBeCloseTo(166.67, 1);
    expect(r.threshold?.level).toBe(4);
    expect(r.basePay).toBeCloseTo(594); // 33 * 18
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(360); // 20 * 18 total hours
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
      { totalValue: 1400, hoursWorked: 9, nightHours: 0, dayOffHours: 0 },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0, dayOffHours: 0 },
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
    const entries = [{ totalValue: 1200, hoursWorked: 10, nightHours: 0, dayOffHours: 0 }];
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

describe('CalculationService — contract (umowa o pracę)', () => {
  const service = new CalculationService();

  // monthlySalary 5000, workingHoursNorm 168 -> hourlyRate = 29.7619...
  // minimumWage 4806, workingHoursNorm 168 -> nightRate = 0.20*4806/168 = 5.721428...
  // These match the real 2026 Polish figures used to validate the formulas by hand.
  const baseSettings: ContractCalcSettings = {
    monthlySalary: 5000,
    minimumWage: 4806,
    workingHoursNorm: 168,
    akordThresholds: [
      { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
      { level: 2, minValue: 100, maxValue: 149.99, rate: 0.05 },
      { level: 3, minValue: 150, maxValue: 999999, rate: 0.06 },
    ],
  };

  describe('calculateDailyContract', () => {
    it('never allocates base salary to a single day', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 8,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.basePay).toBe(0);
    });

    it('pays the night differential from minimumWage/workingHoursNorm, not monthlySalary', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 8,
        nightHours: 2,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      // 0.20 * 4806 / 168 = 5.721428... ; * 2 nightHours = 11.442857 -> 11.44
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.nightBonus).toBeCloseTo(11.44, 2);
    });

    it('pays overtime as full hourlyRate x1.5 (day) / x2.0 (night), not a surcharge on top', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 10,
        nightHours: 0,
        overtimeDayHours: 1,
        overtimeNightHours: 1,
        dayOffHours: 0,
      };
      // hourlyRate = 5000/168 = 29.761904...
      // overtimeBonus = 29.761904*1.5 + 29.761904*2.0 = 44.642857 + 59.523809 = 104.166666
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.overtimeBonus).toBeCloseTo(104.17, 2);
    });

    it('still computes the akord bonus as rate * totalValue via the existing threshold mechanism', () => {
      const input: ContractDailyInput = {
        totalValue: 1300,
        hoursWorked: 8,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      // productivity = 162.5 -> level 3, rate 0.06 -> 0.06*1300 = 78
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.threshold?.level).toBe(3);
      expect(result.akordBonus).toBe(78);
    });

    it('prices day-off hours on a single day at hourlyRate x2 without adding them to the total', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 6,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 6,
      };
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.dayOffWorkPay).toBeCloseTo(357.14, 2);
      expect(result.total).toBe(0);
    });

    it('returns all zeros when hoursWorked is zero', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 0,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.total).toBe(0);
      expect(result.productivity).toBeNull();
    });
  });

  describe('calculateMonthlyContract', () => {
    it('pays monthlySalary once (not per entry) plus summed night/overtime/akord/custom bonuses', () => {
      const entries: ContractDailyInput[] = [
        { totalValue: 0, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, dayOffHours: 0 },
        { totalValue: 0, hoursWorked: 8, nightHours: 2, overtimeDayHours: 1, overtimeNightHours: 0, dayOffHours: 0 },
      ];
      const result = service.calculateMonthlyContract(entries, baseSettings, 300);

      expect(result.totalHours).toBe(16);
      expect(result.basePay).toBe(5000); // monthlySalary, once — not 5000 * some hours factor
      // nightBonus = 0.20*4806/168 * 2 = 11.442857 -> 11.44
      expect(result.nightBonus).toBeCloseTo(11.44, 2);
      // overtimeBonus = (5000/168)*1.5*1 = 44.642857 -> 44.64
      expect(result.overtimeBonus).toBeCloseTo(44.64, 2);
      expect(result.customBonusesTotal).toBe(300);
      expect(result.netTotal).toBeNull(); // populated by EntriesService, not here
      expect(result.total).toBeCloseTo(5000 + 11.44 + 44.64 + 300, 1);
    });

    it('pays day-off work at hourlyRate x2 outside the monthly total', () => {
      const entries: ContractDailyInput[] = [
        { totalValue: 0, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, dayOffHours: 8 },
        { totalValue: 0, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, dayOffHours: 0 },
      ];
      const result = service.calculateMonthlyContract(entries, baseSettings, 0);

      expect(result.totalDayOffHours).toBe(8);
      expect(result.dayOffWorkPay).toBeCloseTo(476.19, 2);
      expect(result.total).toBe(5000);
      expect(result.settlementPeriod).toBeNull();
    });

    it('still pays the full base salary for a month with zero logged hours', () => {
      const result = service.calculateMonthlyContract([], baseSettings, 0);
      expect(result.basePay).toBe(baseSettings.monthlySalary);
      expect(result.total).toBe(baseSettings.monthlySalary);
    });
  });
});
