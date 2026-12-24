import type { ContractCalcSettings, ContractDailyInput } from '../types/calculation.types';
import { ContractCalculationService } from './contract-calculation.service';

describe('ContractCalculationService', () => {
  const service = new ContractCalculationService();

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

  describe('calculateDaily', () => {
    it('never allocates base salary to a single day', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 8,
        managerialHours: 0,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      const result = service.calculateDaily(input, baseSettings);
      expect(result.basePay).toBe(0);
    });

    it('pays the night differential from minimumWage/workingHoursNorm, not monthlySalary', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 8,
        managerialHours: 0,
        nightHours: 2,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      const result = service.calculateDaily(input, baseSettings);
      expect(result.nightBonus).toBeCloseTo(11.44, 2);
    });

    it('pays overtime as full hourlyRate x1.5 (day) / x2.0 (night), not a surcharge on top', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 10,
        managerialHours: 0,
        nightHours: 0,
        overtimeDayHours: 1,
        overtimeNightHours: 1,
        dayOffHours: 0,
      };
      const result = service.calculateDaily(input, baseSettings);
      expect(result.overtimeBonus).toBeCloseTo(104.17, 2);
    });

    it('still computes the akord bonus as rate * totalValue via the existing threshold mechanism', () => {
      const input: ContractDailyInput = {
        totalValue: 1300,
        hoursWorked: 8,
        managerialHours: 0,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      const result = service.calculateDaily(input, baseSettings);
      expect(result.threshold?.level).toBe(3);
      expect(result.akordBonus).toBe(78);
    });

    it('prices day-off hours on a single day at hourlyRate x2 without adding them to the total', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 6,
        managerialHours: 0,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 6,
      };
      const result = service.calculateDaily(input, baseSettings);
      expect(result.dayOffWorkPay).toBeCloseTo(357.14, 2);
      expect(result.total).toBe(0);
    });

    it('returns all zeros when hoursWorked is zero', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 0,
        managerialHours: 0,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: 0,
      };
      const result = service.calculateDaily(input, baseSettings);
      expect(result.total).toBe(0);
      expect(result.productivity).toBeNull();
    });
  });

  describe('calculateMonthly', () => {
    it('pays monthlySalary once (not per entry) plus summed night/overtime/akord/custom bonuses', () => {
      const entries: ContractDailyInput[] = [
        {
          totalValue: 0,
          hoursWorked: 8,
          managerialHours: 0,
          nightHours: 0,
          overtimeDayHours: 0,
          overtimeNightHours: 0,
          dayOffHours: 0,
        },
        {
          totalValue: 0,
          hoursWorked: 8,
          managerialHours: 0,
          nightHours: 2,
          overtimeDayHours: 1,
          overtimeNightHours: 0,
          dayOffHours: 0,
        },
      ];
      const result = service.calculateMonthly(entries, baseSettings, 300);

      expect(result.totalHours).toBe(16);
      expect(result.basePay).toBe(5000);
      expect(result.nightBonus).toBeCloseTo(11.44, 2);
      expect(result.overtimeBonus).toBeCloseTo(44.64, 2);
      expect(result.customBonusesTotal).toBe(300);
      expect(result.netTotal).toBeNull();
      expect(result.total).toBeCloseTo(5000 + 11.44 + 44.64 + 300, 1);
    });

    it('pays day-off work at hourlyRate x2 outside the monthly total', () => {
      const entries: ContractDailyInput[] = [
        {
          totalValue: 0,
          hoursWorked: 8,
          managerialHours: 0,
          nightHours: 0,
          overtimeDayHours: 0,
          overtimeNightHours: 0,
          dayOffHours: 8,
        },
        {
          totalValue: 0,
          hoursWorked: 8,
          managerialHours: 0,
          nightHours: 0,
          overtimeDayHours: 0,
          overtimeNightHours: 0,
          dayOffHours: 0,
        },
      ];
      const result = service.calculateMonthly(entries, baseSettings, 0);

      expect(result.totalDayOffHours).toBe(8);
      expect(result.dayOffWorkPay).toBeCloseTo(476.19, 2);
      expect(result.total).toBe(5000);
      expect(result.settlementPeriod).toBeNull();
    });

    it('still pays the full base salary for a month with zero logged hours', () => {
      const result = service.calculateMonthly([], baseSettings, 0);
      expect(result.basePay).toBe(baseSettings.monthlySalary);
      expect(result.total).toBe(baseSettings.monthlySalary);
    });
  });
});

describe('ContractCalculationService with managerial hours', () => {
  it('leaves them out of the productivity that picks the akord threshold', () => {
    const settings = {
      monthlySalary: 5000,
      minimumWage: 4806,
      workingHoursNorm: 160,
      akordThresholds: [{ level: 1, minValue: 150, maxValue: 999, rate: 0.1 }],
    };
    const input = {
      totalValue: 1050,
      hoursWorked: 8,
      managerialHours: 1,
      nightHours: 0,
      overtimeDayHours: 0,
      overtimeNightHours: 0,
      dayOffHours: 0,
    };
    const service = new ContractCalculationService();
    expect(service.calculateDaily(input, settings)).toMatchObject({ productivity: 150, akordBonus: 105 });
    expect(service.calculateMonthly([input], settings, 0)).toMatchObject({
      productivity: 150,
      akordBonus: 105,
      totalManagerialHours: 1,
    });
  });
});
