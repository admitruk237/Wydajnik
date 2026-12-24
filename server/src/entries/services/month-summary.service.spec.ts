import type { MonthResponse } from '../dto';
import { buildEntriesServices, type PlannedDay, type StoredEntry } from '../testing/build-entries-services';

const EIGHT_HOUR_SHIFT = { startTime: '08:00:00', endTime: '16:00:00' };

const agencySettings = {
  employmentType: 'zlecenie',
  paymentType: 'per_hour',
  nightBonusEnabled: false,
  nightBonusRate: 0,
  housingBonusEnabled: false,
  housingBonusAmount: 0,
  thresholds: [{ level: 1, minValue: 0, maxValue: 999, rate: 25 }],
};

const contractDefaults = {
  minimumWage: 4806,
  isUnder26: false,
  ppkEnabled: false,
  elevatedTaxCosts: false,
  settlementPeriodMonths: 3,
  customBonuses: [],
};

describe('MonthSummaryService.getMonth for an agency worker', () => {
  function getJune(stored: StoredEntry[], settings: object = agencySettings): Promise<MonthResponse> {
    return buildEntriesServices({ stored, settings }).monthSummaryService.getMonth('u1', '2026-06');
  }

  it('returns per-day results, the monthly summary and widgets', async () => {
    const { days, monthly, widgets } = await getJune(
      [
        { id: 'e1', date: '2026-06-01', totalValue: 1400, startTime: '20:00:00', endTime: '05:00:00' },
        { id: 'e2', date: '2026-06-02', totalValue: 1600, startTime: '08:00:00', endTime: '17:00:00' },
      ],
      {
        ...agencySettings,
        nightBonusEnabled: true,
        nightBonusRate: 5,
        housingBonusEnabled: true,
        housingBonusAmount: 20,
        thresholds: [
          { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
          { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
          { level: 3, minValue: 156, maxValue: 999, rate: 33 },
        ],
      },
    );

    expect(days).toHaveLength(2);
    expect(days[0]).toMatchObject({ startTime: '20:00', endTime: '05:00' });
    expect(days[1]).toMatchObject({ startTime: '08:00', endTime: '17:00' });
    expect(days[0].result.threshold?.level).toBe(2);
    expect(monthly.threshold?.level).toBe(3);
    expect(widgets.currentThreshold?.level).toBe(3);
  });

  it('keeps the stored hours of a summary row without shift times', async () => {
    const { days } = await getJune([
      {
        id: 'summary-1',
        date: '2026-06-01',
        totalValue: 1200,
        hoursWorked: 40,
        nightHours: 8,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        startTime: null,
        endTime: null,
      },
    ]);

    expect(days).toHaveLength(1);
    expect(days[0]).toMatchObject({ startTime: null, endTime: null, hoursWorked: 40 });
  });

  describe('with leave paid by the agency', () => {
    const paidLeave = {
      agencyPaysVacation: true,
      vacationHourlyRate: 20,
      agencyPaysSickLeave: true,
      sickLeavePercent: 80,
    };

    function getNovember(overrides: object = {}): Promise<MonthResponse> {
      return buildEntriesServices({
        stored: [
          { id: 'e1', date: '2026-10-05', totalValue: 1000, ...EIGHT_HOUR_SHIFT },
          { id: 'e2', date: '2026-11-02', totalValue: 1000, ...EIGHT_HOUR_SHIFT },
        ],
        planned: [
          { date: '2026-11-10', dayType: 'vacation', leaveHours: 8 },
          { date: '2026-11-11', dayType: 'sick' },
        ],
        settings: { ...agencySettings, ...paidLeave, ...overrides },
      }).monthSummaryService.getMonth('u1', '2026-11');
    }

    it('pays vacation hours at the agency rate and sick days at a share of the average day', async () => {
      const { monthly } = await getNovember();
      expect(monthly).toMatchObject({ leaveSupplement: 160, sickPay: 160, total: 200 + 160 + 160 });
    });

    it('ignores leave the agency does not pay', async () => {
      const { monthly } = await getNovember({ agencyPaysVacation: false, agencyPaysSickLeave: false });
      expect(monthly).toMatchObject({ leaveSupplement: 0, sickPay: 0, total: 200 });
    });
  });

  it('returns managerial hours per day and leaves them out of the productivity', async () => {
    const { days, monthly } = await getJune([
      { id: 'e1', date: '2026-06-02', totalValue: 700, managerialHours: 1, ...EIGHT_HOUR_SHIFT },
    ]);
    expect(days[0]).toMatchObject({ hoursWorked: 8, managerialHours: 1, result: { productivity: 100, total: 200 } });
    expect(monthly).toMatchObject({ productivity: 100, totalManagerialHours: 1, total: 200 });
  });
});

describe('MonthSummaryService.getMonth for an employee', () => {
  const settings = { employmentType: 'umowa_o_prace' };

  it('attaches the salary once and adds bonuses, net pay and widgets', async () => {
    const { monthSummaryService } = buildEntriesServices({
      stored: [
        { id: 'e1', date: '2026-06-01', totalValue: 1300, startTime: '13:00:00', endTime: '23:00:00' },
        { id: 'e2', date: '2026-06-02', totalValue: 0, ...EIGHT_HOUR_SHIFT },
      ],
      settings,
      contractSettings: {
        ...contractDefaults,
        monthlySalary: 5000,
        akordThresholds: [
          { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
          { level: 2, minValue: 100, maxValue: 149.99, rate: 0.05 },
          { level: 3, minValue: 150, maxValue: 999999, rate: 0.06 },
        ],
        customBonuses: [{ amount: 100 }, { amount: 200 }],
      },
    });
    const { days, monthly, widgets } = await monthSummaryService.getMonth('u1', '2026-06');

    expect(days).toHaveLength(2);
    expect(days[0]).toMatchObject({ overtimeDayHours: 1, overtimeNightHours: 1 });
    expect(days[0].result).toMatchObject({ overtimeBonus: 104.17, basePay: 0, nightBonus: 5.72 });
    expect(monthly).toMatchObject({
      customBonusesTotal: 300,
      totalHours: 18,
      totalOvertimeDayHours: 1,
      totalOvertimeNightHours: 1,
      basePay: 5000,
      total: 5409.89,
      netTotal: 4018.06,
    });
    expect(widgets.currentThreshold?.level).toBe(1);
  });

  describe('with work on scheduled days off', () => {
    const contractSettings = {
      ...contractDefaults,
      monthlySalary: 5040,
      akordThresholds: [{ level: 1, minValue: 0, maxValue: 999999, rate: 0 }],
    };
    const novemberRate = 5040 / 160;
    const octoberRate = 5040 / 176;

    function getNovember(stored: StoredEntry[]): Promise<MonthResponse> {
      return buildEntriesServices({
        stored,
        planned: [
          { date: '2026-10-10', dayType: 'off' },
          { date: '2026-11-03', dayType: 'off' },
          { date: '2026-11-04', dayType: 'work', shiftStart: '08:00', shiftEnd: '16:00' },
        ],
        settings,
        contractSettings,
      }).monthSummaryService.getMonth('u1', '2026-11');
    }

    const stored: StoredEntry[] = [
      { id: 'e1', date: '2026-11-03', totalValue: 0, ...EIGHT_HOUR_SHIFT },
      { id: 'e2', date: '2026-11-04', totalValue: 0, startTime: '08:00:00', endTime: '18:00:00' },
      { id: 'e3', date: '2026-10-10', totalValue: 0, startTime: '08:00:00', endTime: '12:00:00' },
    ];

    it('flags day-off work, zeroes its overtime and derives overtime on planned days', async () => {
      const { days, monthly } = await getNovember(stored);

      expect(days[0]).toMatchObject({ isDayOffWork: true, dayOffHours: 8, overtimeDayHours: 0 });
      expect(days[1]).toMatchObject({
        isDayOffWork: false,
        overtimeDayHours: 2,
        scheduledShiftStart: '08:00',
        scheduledShiftEnd: '16:00',
      });
      expect(monthly.totalDayOffHours).toBe(8);
    });

    it('prices day-off work at a double hourly rate and keeps it out of the monthly total', async () => {
      const { days, monthly } = await getNovember(stored);

      expect(days[0].result.dayOffWorkPay).toBe(novemberRate * 2 * 8);
      expect(monthly.dayOffWorkPay).toBe(novemberRate * 2 * 8);
      expect(monthly.total).toBe(5040 + novemberRate * 1.5 * 2);
    });

    it('sums the whole settlement period using each month own hourly rate', async () => {
      const { monthly } = await getNovember(stored);

      expect(monthly.settlementPeriod).toEqual({
        startMonth: '2026-10',
        endMonth: '2026-12',
        dayOffHours: 12,
        dayOffWorkPay: Math.round((novemberRate * 2 * 8 + octoberRate * 2 * 4) * 100) / 100,
        payoutAfter: '2027-01-01',
      });
    });

    it('lists unpaid day-off work as pending, across earlier months too', async () => {
      const { monthly } = await getNovember(stored);

      expect(monthly.pendingDayOffPayouts).toEqual([
        { entryId: 'e3', date: '2026-10-10', hours: 4, amount: Math.round(octoberRate * 2 * 4 * 100) / 100 },
        { entryId: 'e1', date: '2026-11-03', hours: 8, amount: novemberRate * 2 * 8 },
      ]);
      expect(monthly.dayOffPayoutTotal).toBe(0);
    });

    it('keeps stored values for summary rows without start time', async () => {
      const { days } = await getNovember([
        {
          id: 's1',
          date: '2026-11-03',
          totalValue: 100,
          hoursWorked: 40,
          nightHours: 8,
          overtimeDayHours: 3,
          overtimeNightHours: 1,
          startTime: null,
          endTime: null,
        },
      ]);

      expect(days[0]).toMatchObject({
        hoursWorked: 40,
        overtimeDayHours: 3,
        isDayOffWork: false,
        dayOffHours: 0,
      });
    });
  });

  describe('with leave days', () => {
    function getMonth(planned: PlannedDay[], month = '2026-11'): Promise<MonthResponse> {
      return buildEntriesServices({
        stored: [
          { id: 'e1', date: '2026-11-03', totalValue: 1000, ...EIGHT_HOUR_SHIFT },
          { id: 'e2', date: '2026-10-05', totalValue: 1000, ...EIGHT_HOUR_SHIFT },
        ],
        planned,
        settings,
        contractSettings: {
          ...contractDefaults,
          monthlySalary: 4800,
          akordThresholds: [{ level: 1, minValue: 0, maxValue: 999999, rate: 0.05 }],
        },
      }).monthSummaryService.getMonth('u1', month);
    }

    it('adds a vacation supplement at the variable rate of previous months and keeps base salary', async () => {
      const { monthly } = await getMonth([{ date: '2026-11-10', dayType: 'vacation', leaveHours: 16 }]);

      expect(monthly).toMatchObject({
        variableRate: 6.25,
        vacationHours: 16,
        leaveSupplement: 100,
        basePay: 4800,
        total: 4800 + 50 + 100,
      });
    });

    it('subtracts the sick deduction, adds sick pay and includes both in net', async () => {
      const { monthly } = await getMonth([
        { date: '2026-11-10', dayType: 'sick' },
        { date: '2026-11-11', dayType: 'sick' },
      ]);

      expect(monthly).toMatchObject({ sickDays: 2, sickDeduction: 320, basePay: 4800 - 320 });
      expect(monthly.sickPay).toBe(Math.round(((0.8 * (4850 * (1 - 0.1371))) / 30) * 2 * 100) / 100);
      expect(monthly.total).toBe(Math.round((4850 - 320 + monthly.sickPay) * 100) / 100);
      expect(monthly.netTotal).not.toBeNull();
    });

    it('pays force majeure hours at half of salary plus variable rate instead of the salary', async () => {
      const { monthly } = await getMonth([{ date: '2026-11-12', dayType: 'force_majeure', leaveHours: 8 }]);

      expect(monthly).toMatchObject({
        forceMajeureHours: 8,
        basePay: 4800 - 240,
        forceMajeurePay: 145,
        total: 4850 - 240 + 145,
      });
    });

    it('pays only the hourly force majeure part of a worked day', async () => {
      const { monthly } = await getMonth([
        {
          date: '2026-11-03',
          dayType: 'work',
          shiftStart: '08:00',
          shiftEnd: '16:00',
          leaveHours: 2,
          partialLeaveType: 'force_majeure',
          partialLeaveStart: '14:00',
          partialLeaveEnd: '16:00',
        },
      ]);

      expect(monthly).toMatchObject({ forceMajeureHours: 2, basePay: 4800 - 60, forceMajeurePay: 36.25 });
    });

    it('keeps a month with only sick days and no entries positive', async () => {
      const sickDays = Array.from(
        { length: 10 },
        (_, index): PlannedDay => ({
          date: `2026-12-${String(index + 1).padStart(2, '0')}`,
          dayType: 'sick',
        }),
      );
      const { monthly } = await getMonth(sickDays, '2026-12');

      expect(monthly.basePay).toBe(4800 - 1600);
      expect(monthly.sickPay).toBeGreaterThan(0);
      expect(monthly.total).toBe(Math.round((3200 + monthly.sickPay) * 100) / 100);
      expect(monthly.netTotal).toBeGreaterThan(0);
    });

    it('leaves the month untouched when the schedule has no leave', async () => {
      const { monthly } = await getMonth([]);
      expect(monthly).toMatchObject({ leaveSupplement: 0, sickPay: 0, sickDeduction: 0, total: 4850 });
    });
  });
});
