import {
  DAY_OFF_WORK_MULTIPLIER,
  NIGHT_BONUS_SHARE_OF_MINIMUM_WAGE,
  OVERTIME_DAY_MULTIPLIER,
  OVERTIME_NIGHT_MULTIPLIER,
} from '../constants/calculation.constants';
import type { ContractCalcSettings } from '../types/calculation.types';

export interface ContractRates {
  hourlyRate: number;
  nightRate: number;
}

export function computeContractRates(settings: ContractCalcSettings): ContractRates {
  return {
    hourlyRate: settings.monthlySalary / settings.workingHoursNorm,
    nightRate: (NIGHT_BONUS_SHARE_OF_MINIMUM_WAGE * settings.minimumWage) / settings.workingHoursNorm,
  };
}

export function computeDayOffWorkPay(hourlyRate: number, dayOffHours: number): number {
  return hourlyRate * DAY_OFF_WORK_MULTIPLIER * dayOffHours;
}

export function computeOvertimeBonus(hourlyRate: number, overtimeDayHours: number, overtimeNightHours: number): number {
  return (
    hourlyRate * OVERTIME_DAY_MULTIPLIER * overtimeDayHours +
    hourlyRate * OVERTIME_NIGHT_MULTIPLIER * overtimeNightHours
  );
}
