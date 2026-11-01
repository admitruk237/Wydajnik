import {
  calculateLeavePay,
  computeAverageGross,
  computeVariableRate,
  previousMonths,
} from './leave-pay.util';

describe('leave-pay.util', () => {
  it('lists previous calendar months across a year boundary', () => {
    expect(previousMonths('2026-02', 3)).toEqual(['2026-01', '2025-12', '2025-11']);
  });

  it('computes the variable rate from three previous months', () => {
    const rate = computeVariableRate([
      { variablePay: 600, hoursWorked: 160 },
      { variablePay: 700, hoursWorked: 170 },
      { variablePay: 500, hoursWorked: 150 },
    ]);
    expect(rate).toBe(3.75);
  });

  it('returns a zero variable rate without history', () => {
    expect(computeVariableRate([{ variablePay: 0, hoursWorked: 0 }])).toBe(0);
  });

  it('prices 16 vacation and 5 childcare hours at the payslip-like rate', () => {
    const result = calculateLeavePay({
      vacationHours: 16,
      childcareHours: 5,
      sickDays: 0,
      forceMajeureHours: 0,
      hourlySalary: 0,
      monthlySalary: 4680,
      variableRate: 9.58,
      averageGross: 4680,
    });
    expect(result.leaveSupplement).toBe(201.18);
    expect(result.sickDeduction).toBe(0);
    expect(result.sickPay).toBe(0);
  });

  it('deducts one thirtieth of the salary per sick day', () => {
    const result = calculateLeavePay({
      vacationHours: 0,
      childcareHours: 0,
      sickDays: 3,
      forceMajeureHours: 0,
      hourlySalary: 0,
      monthlySalary: 4500,
      variableRate: 0,
      averageGross: 5000,
    });
    expect(result.sickDeduction).toBe(450);
  });

  it('pays 80 percent of the net-of-ZUS average per sick day', () => {
    const result = calculateLeavePay({
      vacationHours: 0,
      childcareHours: 0,
      sickDays: 3,
      forceMajeureHours: 0,
      hourlySalary: 0,
      monthlySalary: 4500,
      variableRate: 0,
      averageGross: 5000,
    });
    expect(result.sickPay).toBe(345.16);
  });

  it('falls back to the salary when no past month has entries', () => {
    expect(computeAverageGross([], 4680)).toBe(4680);
    expect(computeAverageGross([4000, 5000], 4680)).toBe(4500);
  });

  it('pays half of the hourly salary plus variable rate for force majeure hours', () => {
    const result = calculateLeavePay({
      vacationHours: 0,
      childcareHours: 0,
      sickDays: 0,
      forceMajeureHours: 8,
      monthlySalary: 4680,
      hourlySalary: 27.86,
      variableRate: 9.58,
      averageGross: 4680,
    });
    expect(result.forceMajeureDeduction).toBe(222.88);
    expect(result.forceMajeurePay).toBe(149.76);
  });
});
