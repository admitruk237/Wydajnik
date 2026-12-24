import type { DailyResult, LeaveSummary } from '../types/calculation.types';

export const NIGHT_BONUS_SHARE_OF_MINIMUM_WAGE = 0.2;

export const OVERTIME_DAY_MULTIPLIER = 1.5;
export const OVERTIME_NIGHT_MULTIPLIER = 2;
export const DAY_OFF_WORK_MULTIPLIER = 2;

export const SICK_PAY_SHARE = 0.8;
export const FORCE_MAJEURE_PAY_SHARE = 0.5;
export const SICK_DAY_SALARY_DIVISOR = 30;
export const VARIABLE_RATE_LOOKBACK_MONTHS = 3;
export const AVERAGE_GROSS_LOOKBACK_MONTHS = 12;

export const EMPLOYEE_SOCIAL_INSURANCE_RATE = 0.1371;

export const EMPTY_DAILY_RESULT: DailyResult = {
  productivity: null,
  threshold: null,
  basePay: 0,
  nightBonus: 0,
  housingBonus: 0,
  overtimeBonus: 0,
  akordBonus: 0,
  dayOffWorkPay: 0,
  total: 0,
};

export const ZERO_LEAVE_SUMMARY: LeaveSummary = {
  vacationHours: 0,
  childcareHours: 0,
  sickDays: 0,
  variableRate: 0,
  leaveSupplement: 0,
  sickDeduction: 0,
  sickPay: 0,
  forceMajeureHours: 0,
  forceMajeureDeduction: 0,
  forceMajeurePay: 0,
};
