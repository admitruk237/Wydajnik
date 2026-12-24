import { roundMoney } from '../../common/utils/round-money.util';
import { sumBy } from '../../common/utils/sum-by.util';
import {
  EMPLOYEE_SOCIAL_INSURANCE_RATE,
  FORCE_MAJEURE_PAY_SHARE,
  SICK_DAY_SALARY_DIVISOR,
  SICK_PAY_SHARE,
} from '../constants/calculation.constants';
import type { LeaveSummary } from '../types/calculation.types';

export interface PastMonthFigures {
  variablePay: number;
  hoursWorked: number;
}

export interface LeavePayInput {
  vacationHours: number;
  childcareHours: number;
  sickDays: number;
  forceMajeureHours: number;
  monthlySalary: number;
  hourlySalary: number;
  variableRate: number;
  averageGross: number;
}

export function computeVariableRate(months: PastMonthFigures[]): number {
  const hours = sumBy(months, (month) => month.hoursWorked);
  if (hours <= 0) return 0;
  return roundMoney(sumBy(months, (month) => month.variablePay) / hours);
}

export function computeAverageGross(monthlyTotals: number[], fallback: number): number {
  if (!monthlyTotals.length) return fallback;
  return sumBy(monthlyTotals, (total) => total) / monthlyTotals.length;
}

export function calculateLeavePay({
  vacationHours,
  childcareHours,
  sickDays,
  forceMajeureHours,
  monthlySalary,
  hourlySalary,
  variableRate,
  averageGross,
}: LeavePayInput): LeaveSummary {
  const dailySickBase = (averageGross * (1 - EMPLOYEE_SOCIAL_INSURANCE_RATE)) / SICK_DAY_SALARY_DIVISOR;
  return {
    vacationHours,
    childcareHours,
    sickDays,
    variableRate,
    leaveSupplement: roundMoney((vacationHours + childcareHours) * variableRate),
    sickDeduction: roundMoney((monthlySalary / SICK_DAY_SALARY_DIVISOR) * sickDays),
    sickPay: roundMoney(SICK_PAY_SHARE * dailySickBase * sickDays),
    forceMajeureHours,
    forceMajeureDeduction: roundMoney(hourlySalary * forceMajeureHours),
    forceMajeurePay: roundMoney(FORCE_MAJEURE_PAY_SHARE * (hourlySalary + variableRate) * forceMajeureHours),
  };
}
