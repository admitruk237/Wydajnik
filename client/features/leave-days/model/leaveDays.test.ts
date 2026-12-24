import { describe, expect, it } from 'vitest';
import type { ScheduleDay } from '@/entities/schedule';
import {
  buildLeaveDays,
  buildPartialLeaveDay,
  datesBetween,
  groupLeaveRanges,
  withoutPartialLeave,
} from './leaveDays';

function day(date: string, overrides: Partial<ScheduleDay> = {}): ScheduleDay {
  return {
    date,
    dayType: 'work',
    shiftStart: '19:00',
    shiftEnd: '05:00',
    leaveHours: null,
    partialLeaveType: null,
    partialLeaveStart: null,
    partialLeaveEnd: null,
    ...overrides,
  };
}

describe('leaveDays', () => {
  it('lists every date between two dates, inclusive', () => {
    expect(datesBetween('2026-11-29', '2026-12-02')).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);
    expect(datesBetween('2026-11-05', '2026-11-01')).toEqual([]);
  });

  it('turns a planned 19–05 shift into 10 hours of vacation', () => {
    expect(buildLeaveDays('vacation', '2026-11-02', '2026-11-02', [day('2026-11-02')])).toEqual([
      {
        date: '2026-11-02',
        dayType: 'vacation',
        shiftStart: null,
        shiftEnd: null,
        leaveHours: 10,
        partialLeaveType: null,
        partialLeaveStart: null,
        partialLeaveEnd: null,
      },
    ]);
  });

  it('skips planned days off and, without a plan, weekends for vacation', () => {
    const days = buildLeaveDays('vacation', '2026-11-06', '2026-11-09', [
      day('2026-11-06', { dayType: 'off', shiftStart: null, shiftEnd: null }),
    ]);
    expect(days.map((d) => [d.date, d.leaveHours])).toEqual([['2026-11-09', 8]]);
  });

  it('counts every calendar day for sick leave', () => {
    expect(buildLeaveDays('sick', '2026-11-06', '2026-11-09', []).map((d) => d.date)).toEqual([
      '2026-11-06',
      '2026-11-07',
      '2026-11-08',
      '2026-11-09',
    ]);
  });

  it('groups leave into ranges, bridging a weekend', () => {
    const ranges = groupLeaveRanges([
      day('2026-11-06', { dayType: 'vacation', leaveHours: 8 }),
      day('2026-11-09', { dayType: 'vacation', leaveHours: 10 }),
      day('2026-11-10', { dayType: 'sick' }),
      day('2026-11-11'),
    ]);
    expect(ranges).toEqual([
      {
        type: 'vacation',
        from: '2026-11-06',
        to: '2026-11-09',
        dates: ['2026-11-06', '2026-11-09'],
        hours: 18,
        partialStart: null,
        partialEnd: null,
      },
      {
        type: 'sick',
        from: '2026-11-10',
        to: '2026-11-10',
        dates: ['2026-11-10'],
        hours: 0,
        partialStart: null,
        partialEnd: null,
      },
    ]);
  });

  it('keeps the planned shift and adds hourly force majeure on top of it', () => {
    const day = buildPartialLeaveDay('force_majeure', '2026-11-02', '03:00', '05:00', day19to05());
    expect(day).toMatchObject({
      dayType: 'work',
      shiftStart: '19:00',
      shiftEnd: '05:00',
      partialLeaveType: 'force_majeure',
      partialLeaveStart: '03:00',
      partialLeaveEnd: '05:00',
      leaveHours: 2,
    });
    expect(buildPartialLeaveDay('childcare', '2026-11-02', '08:', '10:00', undefined)).toBeNull();
  });

  it('lists hourly leave as its own range and can clear it again', () => {
    const partial = buildPartialLeaveDay('childcare', '2026-11-02', '08:00', '10:00', undefined);
    expect(partial).not.toBeNull();
    if (!partial) return;
    expect(groupLeaveRanges([partial])).toEqual([
      {
        type: 'childcare',
        from: '2026-11-02',
        to: '2026-11-02',
        dates: ['2026-11-02'],
        hours: 2,
        partialStart: '08:00',
        partialEnd: '10:00',
      },
    ]);
    expect(withoutPartialLeave(partial)).toMatchObject({
      dayType: 'work',
      partialLeaveType: null,
      leaveHours: null,
    });
  });
});

function day19to05(): ScheduleDay {
  return day('2026-11-02');
}
