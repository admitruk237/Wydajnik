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
