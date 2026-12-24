import { BadRequestException } from '@nestjs/common';
import { buildEntriesServices, type StoredEntry } from '../testing/build-entries-services';

describe('EntriesService.upsert', () => {
  it('derives and saves worked and night hours from start and end time', async () => {
    const { entriesService, saved } = buildEntriesServices({});
    await entriesService.upsert('u1', {
      date: '2026-06-01',
      totalValue: 1400,
      startTime: '16:00',
      endTime: '03:00',
    });

    expect(saved[0]).toMatchObject({ startTime: '16:00', endTime: '03:00', hoursWorked: 11, nightHours: 5 });
  });

  it('rejects a shift where start and end time are equal', async () => {
    const { entriesService } = buildEntriesServices({});
    await expect(
      entriesService.upsert('u1', { date: '2026-06-01', totalValue: 1400, startTime: '08:00', endTime: '08:00' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('applies the schedule when an entry is upserted', async () => {
    const { entriesService, saved } = buildEntriesServices({
      planned: [{ date: '2026-11-04', dayType: 'work', shiftStart: '18:00', shiftEnd: '02:00' }],
    });
    await entriesService.upsert('u1', {
      date: '2026-11-04',
      totalValue: 0,
      startTime: '18:00',
      endTime: '04:00',
    });

    expect(saved[0]).toMatchObject({ overtimeNightHours: 2, overtimeDayHours: 0 });
  });

  it('saves managerial hours and defaults them to zero', async () => {
    const { entriesService, saved } = buildEntriesServices({});
    const body = { date: '2026-06-01', totalValue: 1400, startTime: '08:00', endTime: '16:00' };
    await entriesService.upsert('u1', { ...body, managerialHours: 1 });
    await entriesService.upsert('u1', body);

    expect(saved.map(({ managerialHours }) => managerialHours)).toEqual([1, 0]);
  });

  it('rejects more managerial hours than the shift lasts', async () => {
    const { entriesService } = buildEntriesServices({});
    const body = { date: '2026-06-01', totalValue: 1400, startTime: '08:00', endTime: '16:00', managerialHours: 9 };
    await expect(entriesService.upsert('u1', body)).rejects.toThrow(BadRequestException);
  });
});

describe('EntriesService.createSummary', () => {
  const shift = { startTime: '08:00:00', endTime: '16:00:00' };

  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-06-20T12:00:00Z') }));
  afterEach(() => jest.useRealTimers());

  it('creates a new summary row the day before the earliest real entry', async () => {
    const { entriesService, saved } = buildEntriesServices({ stored: [{ date: '2026-06-15', ...shift }] });
    await entriesService.createSummary('u1', { totalValue: 1200, hoursWorked: 40, nightHours: 8 });

    expect(saved[0]).toMatchObject({
      date: '2026-06-14',
      totalValue: 1200,
      hoursWorked: 40,
      nightHours: 8,
      overtimeDayHours: 0,
      overtimeNightHours: 0,
      startTime: null,
      endTime: null,
    });
  });

  it('updates the existing summary row instead of creating a second one', async () => {
    const existingSummary: StoredEntry = {
      id: 'summary-1',
      date: '2026-06-14',
      totalValue: 1000,
      hoursWorked: 30,
      nightHours: 5,
      startTime: null,
      endTime: null,
    };
    const { entriesService, saved } = buildEntriesServices({
      stored: [existingSummary, { date: '2026-06-15', ...shift }],
    });
    await entriesService.createSummary('u1', { totalValue: 1500, hoursWorked: 45, nightHours: 10 });

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: 'summary-1',
      date: '2026-06-14',
      totalValue: 1500,
      hoursWorked: 45,
    });
  });

  it('walks back across a month boundary when the candidate date already holds a real entry', async () => {
    const { entriesService, saved } = buildEntriesServices({
      stored: [
        { date: '2026-05-31', startTime: '20:00:00', endTime: '04:00:00' },
        { date: '2026-06-01', ...shift },
      ],
    });
    await entriesService.createSummary('u1', { totalValue: 500, hoursWorked: 20, nightHours: 0 });

    expect(saved.map(({ date }) => date)).toEqual(['2026-05-30']);
  });

  it('leaves yesterday free for the next real entry when the user has no entries at all', async () => {
    const { entriesService, saved } = buildEntriesServices({});
    await entriesService.createSummary('u1', { totalValue: 300, hoursWorked: 15, nightHours: 2 });

    expect(saved[0].date).toBe('2026-06-18');
  });

  it('rejects nightHours greater than hoursWorked', async () => {
    const { entriesService } = buildEntriesServices({});
    await expect(
      entriesService.createSummary('u1', { totalValue: 100, hoursWorked: 5, nightHours: 6 }),
    ).rejects.toThrow(BadRequestException);
  });
});
