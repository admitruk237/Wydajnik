import { BadRequestException } from '@nestjs/common';
import { EntriesService } from './entries.service';
import { CalculationService } from '../calculation/calculation.service';

function noScheduleService() {
  return {
    findRange: jest.fn().mockResolvedValue([]),
    findByDate: jest.fn().mockResolvedValue(null),
  } as any;
}

describe('EntriesService.getMonth', () => {
  const calc = new CalculationService();

  const settings = {
    paymentType: 'per_hour',
    nightBonusEnabled: true,
    nightBonusRate: 5,
    housingBonusEnabled: true,
    housingBonusAmount: 20,
    thresholds: [
      { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
      { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
      { level: 3, minValue: 156, maxValue: 999, rate: 33 },
    ],
  };

  const repo = {
    find: jest.fn().mockResolvedValue([
      { id: 'e1', date: '2026-06-01', totalValue: 1400, hoursWorked: 9, nightHours: 2, startTime: '20:00:00', endTime: '05:00:00' },
      { id: 'e2', date: '2026-06-02', totalValue: 1600, hoursWorked: 9, nightHours: 0, startTime: '08:00:00', endTime: '17:00:00' },
    ]),
  } as any;

  const settingsService = {
    getForUser: jest.fn().mockResolvedValue({ ...settings, employmentType: 'zlecenie' }),
  } as any;
  const contractSettingsService = {} as any;
  const scheduleService = noScheduleService();

  it('returns per-day results + monthly summary + widgets', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days).toHaveLength(2);
    expect(result.days[0].result.threshold?.level).toBe(2);
    expect(result.days[0].startTime).toBe('20:00');
    expect(result.days[0].endTime).toBe('05:00');
    expect(result.monthly.threshold?.level).toBe(3);
    expect(result.widgets.currentThreshold?.level).toBe(3);
  });

  it('strips seconds from Postgres time columns (HH:MM:SS -> HH:mm)', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days[0].startTime).toBe('20:00');
    expect(result.days[0].endTime).toBe('05:00');
    expect(result.days[1].startTime).toBe('08:00');
    expect(result.days[1].endTime).toBe('17:00');
  });
});

describe('EntriesService.getMonth (zlecenie with agency-paid leave)', () => {
  const calc = new CalculationService();
  const zlecenieSettings = {
    employmentType: 'zlecenie',
    paymentType: 'per_hour',
    nightBonusEnabled: false,
    nightBonusRate: 0,
    housingBonusEnabled: false,
    housingBonusAmount: 0,
    thresholds: [{ level: 1, minValue: 0, maxValue: 999, rate: 25 }],
    agencyPaysVacation: true,
    vacationHourlyRate: 20,
    agencyPaysSickLeave: true,
    sickLeavePercent: 80,
  };
  const entryRows = [
    { id: 'e1', date: '2026-10-05', totalValue: 1000, hoursWorked: 8, nightHours: 0, startTime: '08:00:00', endTime: '16:00:00' },
    { id: 'e2', date: '2026-11-02', totalValue: 1000, hoursWorked: 8, nightHours: 0, startTime: '08:00:00', endTime: '16:00:00' },
  ];
  const repo = {
    find: jest.fn().mockImplementation(({ where }) => {
      const [from, to] = where.date.value;
      return Promise.resolve(entryRows.filter((r) => r.date >= from && r.date <= to));
    }),
  } as any;
  const plans = [
    { date: '2026-11-10', dayType: 'vacation', shiftStart: null, shiftEnd: null, leaveHours: 8 },
    { date: '2026-11-11', dayType: 'sick', shiftStart: null, shiftEnd: null, leaveHours: null },
  ];
  const scheduleService = {
    findRange: jest.fn().mockImplementation((_user: string, from: string, to: string) =>
      Promise.resolve(plans.filter((p) => p.date >= from && p.date <= to)),
    ),
    findByDate: jest.fn().mockResolvedValue(null),
  } as any;

  function buildService(overrides: object = {}) {
    const settingsService = {
      getForUser: jest.fn().mockResolvedValue({ ...zlecenieSettings, ...overrides }),
    } as any;
    return new EntriesService(repo, calc, settingsService, {} as any, scheduleService);
  }

  it('pays vacation hours at the agency rate and sick days at a share of the average day', async () => {
    const result = await buildService().getMonth('u1', '2026-11');

    expect(result.monthly.leaveSupplement).toBe(160);
    expect(result.monthly.sickPay).toBe(160);
    expect(result.monthly.total).toBe(200 + 160 + 160);
  });

  it('ignores leave the agency does not pay', async () => {
    const result = await buildService({ agencyPaysVacation: false, agencyPaysSickLeave: false }).getMonth('u1', '2026-11');

    expect(result.monthly.leaveSupplement).toBe(0);
    expect(result.monthly.sickPay).toBe(0);
    expect(result.monthly.total).toBe(200);
  });
});

describe('EntriesService.getMonth (umowa_o_prace)', () => {
  const calc = new CalculationService();

  const contractSettings = {
    monthlySalary: 5000,
    minimumWage: 4806,
    isUnder26: false,
    ppkEnabled: false,
    elevatedTaxCosts: false,
    settlementPeriodMonths: 3,
    akordThresholds: [
      { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
      { level: 2, minValue: 100, maxValue: 149.99, rate: 0.05 },
      { level: 3, minValue: 150, maxValue: 999999, rate: 0.06 },
    ],
    customBonuses: [{ amount: 100 }, { amount: 200 }],
  };

  const repo = {
    find: jest.fn().mockResolvedValue([
      {
        id: 'e1',
        date: '2026-06-01',
        totalValue: 1300,
        hoursWorked: 10,
        nightHours: 2,
        overtimeDayHours: 1,
        overtimeNightHours: 1,
        startTime: '13:00:00',
        endTime: '23:00:00',
      },
      {
        id: 'e2',
        date: '2026-06-02',
        totalValue: 0,
        hoursWorked: 8,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        startTime: '08:00:00',
        endTime: '16:00:00',
      },
    ]),
  } as any;

  const settingsService = {
    getForUser: jest.fn().mockResolvedValue({ employmentType: 'umowa_o_prace' }),
  } as any;
  const contractSettingsService = {
    getForUser: jest.fn().mockResolvedValue(contractSettings),
  } as any;
  const scheduleService = noScheduleService();

  it('dispatches to the contract calculation path and returns days + monthly + widgets', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-06');

    expect(settingsService.getForUser).toHaveBeenCalledWith('u1');
    expect(contractSettingsService.getForUser).toHaveBeenCalledWith('u1');

    // shape
    expect(result).toEqual(
      expect.objectContaining({
        days: expect.any(Array),
        monthly: expect.any(Object),
        widgets: expect.any(Object),
      }),
    );
    expect(result.days).toHaveLength(2);

    // custom bonuses summed once into the monthly total
    expect(result.monthly.customBonusesTotal).toBe(300); // 100 + 200

    // per-day contract calculation used the mocked overtime hours
    // workingHoursNorm for 2026-06 is 168 (getWorkingHoursNorm(2026, 6))
    // hourlyRate = 5000/168, nightRate = (0.2*4806)/168
    expect(result.days[0].overtimeDayHours).toBe(1);
    expect(result.days[0].overtimeNightHours).toBe(1);
    expect(result.days[0].result.overtimeBonus).toBe(104.17); // 5000/168 * 1.5 + 5000/168 * 2.0
    expect(result.days[0].result.basePay).toBe(0); // base salary is monthly-only, never per day
    expect(result.days[0].result.nightBonus).toBe(5.72); // (0.2*4806)/168 * 1

    // monthly totals aggregate across both entries
    expect(result.monthly.totalHours).toBe(18); // 10 + 8
    expect(result.monthly.totalOvertimeDayHours).toBe(1);
    expect(result.monthly.totalOvertimeNightHours).toBe(1);
    expect(result.monthly.basePay).toBe(5000); // monthlySalary attached once at the monthly level
    expect(result.monthly.total).toBe(5409.89); // 5000 + 11.44(ish) + 104.17(ish) + 0 akord + 300 custom bonuses

    // net salary computed from the monthly gross total, using raw ContractSettings flags
    expect(result.monthly.netTotal).not.toBeNull();
    expect(typeof result.monthly.netTotal).toBe('number');
    expect(result.monthly.netTotal).toBe(4018.06);

    // widgets computed from the contract akord thresholds
    expect(result.widgets.currentThreshold?.level).toBeDefined();
  });
});

describe('EntriesService.upsert', () => {
  const calc = new CalculationService();
  const settingsService = {} as any;
  const contractSettingsService = {} as any;
  const scheduleService = noScheduleService();

  it('derives and saves hoursWorked/nightHours from start/end time', async () => {
    const saved: any[] = [];
    const repo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    await svc.upsert('u1', {
      date: '2026-06-01',
      totalValue: 1400,
      startTime: '16:00',
      endTime: '03:00',
    } as any);

    expect(saved[0].startTime).toBe('16:00');
    expect(saved[0].endTime).toBe('03:00');
    expect(saved[0].hoursWorked).toBe(11);
    expect(saved[0].nightHours).toBe(5);
  });

  it('rejects a shift where start and end time are equal', async () => {
    const repo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn(),
    } as any;
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);

    await expect(
      svc.upsert('u1', {
        date: '2026-06-01',
        totalValue: 1400,
        startTime: '08:00',
        endTime: '08:00',
      } as any),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('EntriesService.getMonth (summary rows)', () => {
  const calc = new CalculationService();

  const settings = {
    paymentType: 'per_hour',
    nightBonusEnabled: false,
    nightBonusRate: 0,
    housingBonusEnabled: false,
    housingBonusAmount: 0,
    thresholds: [{ level: 1, minValue: 0, maxValue: 999, rate: 25 }],
  };

  const repo = {
    find: jest.fn().mockResolvedValue([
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
    ]),
  } as any;

  const settingsService = {
    getForUser: jest.fn().mockResolvedValue({ ...settings, employmentType: 'zlecenie' }),
  } as any;
  const contractSettingsService = {} as any;
  const scheduleService = noScheduleService();

  it('passes through null startTime/endTime without throwing', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days).toHaveLength(1);
    expect(result.days[0].startTime).toBeNull();
    expect(result.days[0].endTime).toBeNull();
    expect(result.days[0].hoursWorked).toBe(40);
  });
});

describe('EntriesService.createSummary', () => {
  const calc = new CalculationService();
  const settingsService = {} as any;
  const contractSettingsService = {} as any;
  const scheduleService = noScheduleService();

  it('creates a new summary row the day before the earliest real entry', async () => {
    const saved: any[] = [];
    const repo = {
      find: jest.fn().mockResolvedValue([
        { date: '2026-06-15', startTime: '08:00:00', endTime: '16:00:00' },
      ]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    await svc.createSummary('u1', { totalValue: 1200, hoursWorked: 40, nightHours: 8 });

    expect(saved[0].date).toBe('2026-06-14');
    expect(saved[0].totalValue).toBe(1200);
    expect(saved[0].hoursWorked).toBe(40);
    expect(saved[0].nightHours).toBe(8);
    expect(saved[0].overtimeDayHours).toBe(0);
    expect(saved[0].overtimeNightHours).toBe(0);
    expect(saved[0].startTime).toBeNull();
    expect(saved[0].endTime).toBeNull();
  });

  it('updates the existing summary row instead of creating a second one', async () => {
    const saved: any[] = [];
    const existingSummary = {
      id: 'summary-1',
      date: '2026-06-14',
      totalValue: 1000,
      hoursWorked: 30,
      nightHours: 5,
      startTime: null,
      endTime: null,
    };
    const repo = {
      find: jest.fn().mockResolvedValue([
        existingSummary,
        { date: '2026-06-15', startTime: '08:00:00', endTime: '16:00:00' },
      ]),
      findOne: jest.fn().mockResolvedValue(existingSummary),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    await svc.createSummary('u1', { totalValue: 1500, hoursWorked: 45, nightHours: 10 });

    expect(saved).toHaveLength(1);
    expect(saved[0].id).toBe('summary-1');
    expect(saved[0].date).toBe('2026-06-14');
    expect(saved[0].totalValue).toBe(1500);
    expect(saved[0].hoursWorked).toBe(45);
  });

  it('walks back across a month boundary when the candidate date already holds a real entry', async () => {
    const saved: any[] = [];
    const findOneCalls: string[] = [];
    const repo = {
      find: jest.fn().mockResolvedValue([
        { date: '2026-06-01', startTime: '08:00:00', endTime: '16:00:00' },
      ]),
      findOne: jest.fn((args: any) => {
        const date = args.where.date;
        findOneCalls.push(date);
        // 2026-05-31 already holds a real entry from the previous month;
        // 2026-05-30 is free.
        if (date === '2026-05-31') {
          return Promise.resolve({ date: '2026-05-31', startTime: '20:00:00', endTime: '04:00:00' });
        }
        return Promise.resolve(null);
      }),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    await svc.createSummary('u1', { totalValue: 500, hoursWorked: 20, nightHours: 0 });

    // earliest real entry is 2026-06-01 -> first candidate 2026-05-31 is
    // occupied by a REAL entry from the previous month -> walks back to
    // 2026-05-30, which is free.
    expect(findOneCalls).toContain('2026-05-31');
    expect(saved[0].date).toBe('2026-05-30');
    // the real entry on 2026-05-31 must be untouched
    expect(saved.find((e) => e.date === '2026-05-31')).toBeUndefined();
  });

  it('falls back to two days ago when the user has no entries at all, leaving yesterday free for the next real entry', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-20T12:00:00Z'));

    const saved: any[] = [];
    const repo = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    try {
      const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
      await svc.createSummary('u1', { totalValue: 300, hoursWorked: 15, nightHours: 2 });
      // Not 2026-06-19 (yesterday) — that's the date `defaultDate()` would
      // suggest for the user's very next "Add entry" click, and colliding
      // there means that entry's upsert would silently overwrite this row.
      expect(saved[0].date).toBe('2026-06-18');
    } finally {
      jest.useRealTimers();
    }
  });

  it('rejects nightHours greater than hoursWorked', async () => {
    const repo = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn(),
    } as any;
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);

    await expect(
      svc.createSummary('u1', { totalValue: 100, hoursWorked: 5, nightHours: 6 }),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('EntriesService schedule integration (umowa_o_prace)', () => {
  const calc = new CalculationService();
  const contractSettings = {
    monthlySalary: 5040,
    minimumWage: 4806,
    isUnder26: false,
    ppkEnabled: false,
    elevatedTaxCosts: false,
    settlementPeriodMonths: 3,
    akordThresholds: [{ level: 1, minValue: 0, maxValue: 999999, rate: 0 }],
    customBonuses: [],
  };
  const settingsService = {
    getForUser: jest.fn().mockResolvedValue({ employmentType: 'umowa_o_prace' }),
  } as any;
  const contractSettingsService = {
    getForUser: jest.fn().mockResolvedValue(contractSettings),
  } as any;

  const entryRows = [
    { id: 'e1', date: '2026-11-03', totalValue: 0, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, startTime: '08:00:00', endTime: '16:00:00' },
    { id: 'e2', date: '2026-11-04', totalValue: 0, hoursWorked: 10, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, startTime: '08:00:00', endTime: '18:00:00' },
    { id: 'e3', date: '2026-10-10', totalValue: 0, hoursWorked: 4, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, startTime: '08:00:00', endTime: '12:00:00' },
  ];
  const repo = {
    find: jest.fn().mockImplementation(({ where }) => {
      if (where.dayOffPaidMonth) {
        return Promise.resolve(entryRows.filter((r) => (r as { dayOffPaidMonth?: string }).dayOffPaidMonth === where.dayOffPaidMonth));
      }
      const [from, to] = where.date.value;
      return Promise.resolve(entryRows.filter((r) => r.date >= from && r.date <= to));
    }),
  } as any;
  const planRows = [
    { date: '2026-10-10', dayType: 'off', shiftStart: null, shiftEnd: null },
    { date: '2026-11-03', dayType: 'off', shiftStart: null, shiftEnd: null },
    { date: '2026-11-04', dayType: 'work', shiftStart: '08:00', shiftEnd: '16:00' },
  ];
  const scheduleService = {
    findRange: jest.fn().mockImplementation((_user: string, from: string, to: string) =>
      Promise.resolve(planRows.filter((p) => p.date >= from && p.date <= to)),
    ),
    findByDate: jest.fn().mockResolvedValue(null),
  } as any;

  it('flags day-off work, zeroes its overtime and derives overtime on planned days', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-11');

    expect(result.days[0].isDayOffWork).toBe(true);
    expect(result.days[0].dayOffHours).toBe(8);
    expect(result.days[0].overtimeDayHours).toBe(0);
    expect(result.days[1].isDayOffWork).toBe(false);
    expect(result.days[1].overtimeDayHours).toBe(2);
    expect(result.days[1].scheduledShiftStart).toBe('08:00');
    expect(result.days[1].scheduledShiftEnd).toBe('16:00');
    expect(result.monthly.totalDayOffHours).toBe(8);
  });

  it('prices day-off work at hourlyRate x2 and keeps it out of the monthly total', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-11');

    const hourlyRate = 5040 / 160;
    expect(result.days[0].result.dayOffWorkPay).toBe(hourlyRate * 2 * 8);
    expect(result.monthly.dayOffWorkPay).toBe(hourlyRate * 2 * 8);
    expect(result.monthly.total).toBe(5040 + hourlyRate * 1.5 * 2);
  });

  it('sums the whole settlement period using each month own hourly rate', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-11');

    const novemberPay = (5040 / 160) * 2 * 8;
    const octoberPay = (5040 / 176) * 2 * 4;
    expect(result.monthly.settlementPeriod).toEqual({
      startMonth: '2026-10',
      endMonth: '2026-12',
      dayOffHours: 12,
      dayOffWorkPay: Math.round((novemberPay + octoberPay) * 100) / 100,
      payoutAfter: '2027-01-01',
    });
  });

  it('lists unpaid day-off work as pending, across earlier months too', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-11');

    expect(result.monthly.pendingDayOffPayouts).toEqual([
      { entryId: 'e3', date: '2026-10-10', hours: 4, amount: Math.round((5040 / 176) * 2 * 4 * 100) / 100 },
      { entryId: 'e1', date: '2026-11-03', hours: 8, amount: (5040 / 160) * 2 * 8 },
    ]);
    expect(result.monthly.dayOffPayoutTotal).toBe(0);
  });

  it('marks a day off as paid into the month before the click and adds it to that month', async () => {
    const paidRows = entryRows.map((row) => ({ ...row }));
    const paidRepo = {
      find: jest.fn().mockImplementation(({ where }) => {
        if (where.dayOffPaidMonth) {
          return Promise.resolve(paidRows.filter((r) => (r as { dayOffPaidMonth?: string }).dayOffPaidMonth === where.dayOffPaidMonth));
        }
        const [from, to] = where.date.value;
        return Promise.resolve(paidRows.filter((r) => r.date >= from && r.date <= to));
      }),
      findOne: jest.fn().mockImplementation(({ where }) => Promise.resolve(paidRows.find((r) => r.id === where.id) ?? null)),
      save: jest.fn((entity: object) => Promise.resolve(entity)),
    } as any;
    const offPlan = {
      ...scheduleService,
      findByDate: jest.fn().mockResolvedValue({ date: '2026-11-03', dayType: 'off', shiftStart: null, shiftEnd: null }),
    } as any;
    const svc = new EntriesService(paidRepo, calc, settingsService, contractSettingsService, offPlan);

    const payout = await svc.markDayOffPaid('u1', 'e1', new Date(2027, 0, 15));
    expect(payout).toEqual({ paidMonth: '2026-12', amount: (5040 / 160) * 2 * 8 });

    const december = await svc.getMonth('u1', '2026-12');
    expect(december.monthly.dayOffPayoutTotal).toBe((5040 / 160) * 2 * 8);
    expect(december.monthly.pendingDayOffPayouts.map((p: { entryId: string }) => p.entryId)).toEqual(['e3']);
    await expect(svc.markDayOffPaid('u1', 'e1', new Date(2027, 0, 15))).rejects.toThrow(BadRequestException);
  });

  it('keeps stored values for summary rows without start time', async () => {
    const summaryRepo = {
      find: jest.fn().mockResolvedValue([
        { id: 's1', date: '2026-11-03', totalValue: 100, hoursWorked: 40, nightHours: 8, overtimeDayHours: 3, overtimeNightHours: 1, startTime: null, endTime: null },
      ]),
    } as any;
    const svc = new EntriesService(summaryRepo, calc, settingsService, contractSettingsService, scheduleService);
    const result = await svc.getMonth('u1', '2026-11');

    expect(result.days[0].hoursWorked).toBe(40);
    expect(result.days[0].overtimeDayHours).toBe(3);
    expect(result.days[0].isDayOffWork).toBe(false);
    expect(result.days[0].dayOffHours).toBe(0);
  });

  it('applies the schedule when an entry is upserted', async () => {
    const saved: any[] = [];
    const upsertRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;
    const planned = {
      findRange: jest.fn(),
      findByDate: jest.fn().mockResolvedValue({ date: '2026-11-04', dayType: 'work', shiftStart: '18:00', shiftEnd: '02:00' }),
    } as any;
    const svc = new EntriesService(upsertRepo, calc, settingsService, contractSettingsService, planned);
    await svc.upsert('u1', { date: '2026-11-04', totalValue: 0, startTime: '18:00', endTime: '04:00' } as any);

    expect(saved[0].overtimeNightHours).toBe(2);
    expect(saved[0].overtimeDayHours).toBe(0);
  });
});

describe('EntriesService leave days (umowa_o_prace)', () => {
  const calc = new CalculationService();
  const contractSettings = {
    monthlySalary: 4800,
    minimumWage: 4806,
    isUnder26: false,
    ppkEnabled: false,
    elevatedTaxCosts: false,
    settlementPeriodMonths: 3,
    akordThresholds: [{ level: 1, minValue: 0, maxValue: 999999, rate: 0.05 }],
    customBonuses: [],
  };
  const entryRows = [
    { id: 'e1', date: '2026-11-03', totalValue: 1000, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, startTime: '08:00:00', endTime: '16:00:00' },
    { id: 'e2', date: '2026-10-05', totalValue: 1000, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0, startTime: '08:00:00', endTime: '16:00:00' },
  ];
  const repo = {
    find: jest.fn().mockImplementation(({ where }) => {
      if (where.dayOffPaidMonth) {
        return Promise.resolve(entryRows.filter((r) => (r as { dayOffPaidMonth?: string }).dayOffPaidMonth === where.dayOffPaidMonth));
      }
      const [from, to] = where.date.value;
      return Promise.resolve(entryRows.filter((r) => r.date >= from && r.date <= to));
    }),
  } as any;
  const settingsService = {
    getForUser: jest.fn().mockResolvedValue({ employmentType: 'umowa_o_prace' }),
  } as any;
  const contractSettingsService = {
    getForUser: jest.fn().mockResolvedValue(contractSettings),
  } as any;

  function buildService(planRows: object[]) {
    const scheduleService = {
      findRange: jest.fn().mockImplementation((_user: string, from: string, to: string) =>
        Promise.resolve((planRows as { date: string }[]).filter((p) => p.date >= from && p.date <= to)),
      ),
      findByDate: jest.fn().mockResolvedValue(null),
    } as any;
    return new EntriesService(repo, calc, settingsService, contractSettingsService, scheduleService);
  }

  it('adds a vacation supplement at the variable rate of previous months and keeps base salary', async () => {
    const svc = buildService([
      { date: '2026-11-10', dayType: 'vacation', shiftStart: null, shiftEnd: null, leaveHours: 16 },
    ]);
    const result = await svc.getMonth('u1', '2026-11');

    expect(result.monthly.variableRate).toBe(6.25);
    expect(result.monthly.vacationHours).toBe(16);
    expect(result.monthly.leaveSupplement).toBe(100);
    expect(result.monthly.basePay).toBe(4800);
    expect(result.monthly.total).toBe(4800 + 50 + 100);
  });

  it('subtracts the sick deduction, adds sick pay and includes both in net', async () => {
    const svc = buildService([
      { date: '2026-11-10', dayType: 'sick', shiftStart: null, shiftEnd: null, leaveHours: null },
      { date: '2026-11-11', dayType: 'sick', shiftStart: null, shiftEnd: null, leaveHours: null },
    ]);
    const result = await svc.getMonth('u1', '2026-11');

    expect(result.monthly.sickDays).toBe(2);
    expect(result.monthly.sickDeduction).toBe(320);
    expect(result.monthly.basePay).toBe(4800 - 320);
    expect(result.monthly.sickPay).toBe(
      Math.round(0.8 * (4850 * (1 - 0.1371)) / 30 * 2 * 100) / 100,
    );
    expect(result.monthly.total).toBe(
      Math.round((4850 - 320 + result.monthly.sickPay) * 100) / 100,
    );
    expect(result.monthly.netTotal).not.toBeNull();
  });

  it('pays force majeure hours at half of salary plus variable rate instead of the salary', async () => {
    const svc = buildService([
      { date: '2026-11-12', dayType: 'force_majeure', shiftStart: null, shiftEnd: null, leaveHours: 8 },
    ]);
    const result = await svc.getMonth('u1', '2026-11');

    expect(result.monthly.forceMajeureHours).toBe(8);
    expect(result.monthly.basePay).toBe(4800 - 240);
    expect(result.monthly.forceMajeurePay).toBe(145);
    expect(result.monthly.total).toBe(4850 - 240 + 145);
  });

  it('pays only the hourly force majeure part of a worked day', async () => {
    const svc = buildService([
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
    const result = await svc.getMonth('u1', '2026-11');

    expect(result.monthly.forceMajeureHours).toBe(2);
    expect(result.monthly.basePay).toBe(4800 - 60);
    expect(result.monthly.forceMajeurePay).toBe(36.25);
  });

  it('keeps a month with only sick days and no entries positive', async () => {
    const sickDays = Array.from({ length: 10 }, (_, i) => ({
      date: `2026-12-${String(i + 1).padStart(2, '0')}`,
      dayType: 'sick',
      shiftStart: null,
      shiftEnd: null,
      leaveHours: null,
    }));
    const result = await buildService(sickDays).getMonth('u1', '2026-12');

    expect(result.monthly.basePay).toBe(4800 - 1600);
    expect(result.monthly.sickPay).toBeGreaterThan(0);
    expect(result.monthly.total).toBe(
      Math.round((3200 + result.monthly.sickPay) * 100) / 100,
    );
    expect(result.monthly.netTotal).toBeGreaterThan(0);
  });

  it('leaves the month untouched when the schedule has no leave', async () => {
    const result = await buildService([]).getMonth('u1', '2026-11');

    expect(result.monthly.leaveSupplement).toBe(0);
    expect(result.monthly.sickPay).toBe(0);
    expect(result.monthly.sickDeduction).toBe(0);
    expect(result.monthly.total).toBe(4850);
  });
});
