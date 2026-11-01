import {
  FORCE_MAJEURE_PAY_SHARE,
  SICK_DAY_SALARY_DIVISOR,
  SICK_PAY_SHARE,
} from './constants/calculation.constants';
import { ZUS_RATE } from './net-salary.util';
import type { LeaveSummary } from './calculation.types';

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

function round(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function previousMonths(month: string, count: number): string[] {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(year, mon - 2 - i, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

export function computeVariableRate(months: PastMonthFigures[]): number {
  const hours = months.reduce((sum, m) => sum + m.hoursWorked, 0);
  if (hours <= 0) return 0;
  const pay = months.reduce((sum, m) => sum + m.variablePay, 0);
  return round(pay / hours);
}

export function computeAverageGross(
  monthlyTotals: number[],
  fallback: number,
): number {
  if (!monthlyTotals.length) return fallback;
  return monthlyTotals.reduce((sum, t) => sum + t, 0) / monthlyTotals.length;
}

export function calculateLeavePay(input: LeavePayInput): LeaveSummary {
  const {
    vacationHours,
    childcareHours,
    sickDays,
    forceMajeureHours,
    monthlySalary,
    hourlySalary,
    variableRate,
    averageGross,
  } = input;
  const dailySickBase =
    (averageGross * (1 - ZUS_RATE)) / SICK_DAY_SALARY_DIVISOR;
  return {
    vacationHours,
    childcareHours,
    sickDays,
    variableRate,
    leaveSupplement: round((vacationHours + childcareHours) * variableRate),
    sickDeduction: round(
      (monthlySalary / SICK_DAY_SALARY_DIVISOR) * sickDays,
    ),
    sickPay: round(SICK_PAY_SHARE * dailySickBase * sickDays),
    forceMajeureHours,
    forceMajeureDeduction: round(hourlySalary * forceMajeureHours),
    forceMajeurePay: round(
      FORCE_MAJEURE_PAY_SHARE * (hourlySalary + variableRate) * forceMajeureHours,
    ),
  };
}
