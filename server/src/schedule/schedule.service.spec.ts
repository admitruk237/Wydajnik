import { BadRequestException } from '@nestjs/common';
import { ScheduleService } from './schedule.service';
import { ScheduleDayEntity } from './entities/schedule-day.entity';

describe('ScheduleService', () => {
  function buildService(
    rows: Partial<ScheduleDayEntity>[] = [],
    employmentType = 'umowa_o_prace',
  ) {
    const saved: Partial<ScheduleDayEntity>[] = [];
    const repo = {
      find: jest.fn().mockResolvedValue(rows),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: Partial<ScheduleDayEntity>) => data),
      save: jest.fn((entity: Partial<ScheduleDayEntity>) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const settings = { getForUser: jest.fn().mockResolvedValue({ employmentType }) };
    return {
      service: new ScheduleService(repo as never, settings as never),
      repo,
      saved,
    };
  }

  it('returns month days with seconds stripped from shift times', async () => {
    const { service } = buildService([
      { date: '2026-06-01', dayType: 'work', shiftStart: '08:00:00', shiftEnd: '16:00:00' },
      { date: '2026-06-02', dayType: 'off', shiftStart: null, shiftEnd: null },
    ]);
    const result = await service.getMonth('u1', '2026-06');
    expect(result.days).toEqual([
      { date: '2026-06-01', dayType: 'work', shiftStart: '08:00', shiftEnd: '16:00', leaveHours: null },
      { date: '2026-06-02', dayType: 'off', shiftStart: null, shiftEnd: null, leaveHours: null },
    ]);
  });

  it('rejects a work day without both shift times', async () => {
    const { service } = buildService();
    await expect(
      service.save('u1', { days: [{ date: '2026-06-01', dayType: 'work', shiftStart: '08:00' }] }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a work day whose start equals its end', async () => {
    const { service } = buildService();
    await expect(
      service.save('u1', {
        days: [{ date: '2026-06-01', dayType: 'work', shiftStart: '08:00', shiftEnd: '08:00' }],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('clears shift times when saving a day off', async () => {
    const { service, saved } = buildService();
    await service.save('u1', {
      days: [{ date: '2026-06-01', dayType: 'off', shiftStart: '08:00', shiftEnd: '16:00' }],
    });
    expect(saved[0].shiftStart).toBeNull();
    expect(saved[0].shiftEnd).toBeNull();
  });

  it('rejects a malformed date on delete', async () => {
    const { service } = buildService();
    await expect(service.remove('u1', 'nope')).rejects.toThrow(BadRequestException);
  });

  it('defaults vacation hours to 8 and clears shift times', async () => {
    const { service, saved } = buildService();
    await service.save('u1', {
      days: [{ date: '2026-06-01', dayType: 'vacation', shiftStart: '08:00', shiftEnd: '16:00' }],
    });
    expect(saved[0].leaveHours).toBe(8);
    expect(saved[0].shiftStart).toBeNull();
  });

  it('keeps the given childcare hours', async () => {
    const { service, saved } = buildService();
    await service.save('u1', {
      days: [{ date: '2026-06-01', dayType: 'childcare', leaveHours: 5 }],
    });
    expect(saved[0].leaveHours).toBe(5);
  });

  it.each([0, -1, 24.5])('rejects vacation hours %s', async (leaveHours) => {
    const { service } = buildService();
    await expect(
      service.save('u1', { days: [{ date: '2026-06-01', dayType: 'vacation', leaveHours }] }),
    ).rejects.toThrow(BadRequestException);
  });

  it('ignores leave hours on a sick day', async () => {
    const { service, saved } = buildService();
    await service.save('u1', {
      days: [{ date: '2026-06-01', dayType: 'sick', leaveHours: 6 }],
    });
    expect(saved[0].leaveHours).toBeNull();
  });

  it.each(['vacation', 'childcare', 'sick'] as const)(
    'rejects %s days for a zlecenie user',
    async (dayType) => {
      const { service } = buildService([], 'zlecenie');
      await expect(
        service.save('u1', { days: [{ date: '2026-06-01', dayType }] }),
      ).rejects.toThrow(BadRequestException);
    },
  );

  it('still accepts work and off days for a zlecenie user', async () => {
    const { service, saved } = buildService([], 'zlecenie');
    await service.save('u1', {
      days: [
        { date: '2026-06-01', dayType: 'work', shiftStart: '08:00', shiftEnd: '16:00' },
        { date: '2026-06-02', dayType: 'off' },
      ],
    });
    expect(saved).toHaveLength(2);
  });
});
