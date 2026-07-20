import { BadRequestException } from '@nestjs/common';
import { EntriesService } from './entries.service';
import { CalculationService } from '../calculation/calculation.service';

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

  it('returns per-day results + monthly summary + widgets', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days).toHaveLength(2);
    expect(result.days[0].result.threshold?.level).toBe(2);
    expect(result.days[0].startTime).toBe('20:00');
    expect(result.days[0].endTime).toBe('05:00');
    expect(result.monthly.threshold?.level).toBe(3);
    expect(result.widgets.currentThreshold?.level).toBe(3);
  });

  it('strips seconds from Postgres time columns (HH:MM:SS -> HH:mm)', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days[0].startTime).toBe('20:00');
    expect(result.days[0].endTime).toBe('05:00');
    expect(result.days[1].startTime).toBe('08:00');
    expect(result.days[1].endTime).toBe('17:00');
  });
});

describe('EntriesService.getMonth (umowa_o_prace)', () => {
  const calc = new CalculationService();

  const contractSettings = {
    monthlySalary: 5000,
    minimumWage: 4806,
    isUnder26: false,
    ppkEnabled: false,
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
        startTime: '20:00:00',
        endTime: '06:00:00',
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

  it('dispatches to the contract calculation path and returns days + monthly + widgets', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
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
    expect(result.days[0].result.nightBonus).toBe(11.44); // (0.2*4806)/168 * 2

    // monthly totals aggregate across both entries
    expect(result.monthly.totalHours).toBe(18); // 10 + 8
    expect(result.monthly.totalOvertimeDayHours).toBe(1);
    expect(result.monthly.totalOvertimeNightHours).toBe(1);
    expect(result.monthly.basePay).toBe(5000); // monthlySalary attached once at the monthly level
    expect(result.monthly.total).toBe(5415.61); // 5000 + 11.44(ish) + 104.17(ish) + 0 akord + 300 custom bonuses

    // net salary computed from the monthly gross total, using raw ContractSettings flags
    expect(result.monthly.netTotal).not.toBeNull();
    expect(typeof result.monthly.netTotal).toBe('number');
    expect(result.monthly.netTotal).toBe(4021.77);

    // widgets computed from the contract akord thresholds
    expect(result.widgets.currentThreshold?.level).toBeDefined();
  });
});

describe('EntriesService.upsert', () => {
  const calc = new CalculationService();
  const settingsService = {} as any;
  const contractSettingsService = {} as any;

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

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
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
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);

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

  it('passes through null startTime/endTime without throwing', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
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

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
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

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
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

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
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
      const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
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
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);

    await expect(
      svc.createSummary('u1', { totalValue: 100, hoursWorked: 5, nightHours: 6 }),
    ).rejects.toThrow(BadRequestException);
  });
});
