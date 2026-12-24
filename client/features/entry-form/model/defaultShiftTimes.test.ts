import { describe, it, expect } from 'vitest';
import type { DailyEntryRow } from '@/entities/entry';
import type { ScheduleDay } from '@/entities/schedule';
import {
  EMPTY_SHIFT_TIMES,
  resolveDefaultShiftTimes,
  shouldReplaceShiftTime,
} from './defaultShiftTimes';

function scheduleDay(overrides: Partial<ScheduleDay> = {}): ScheduleDay {
  return {
    date: '2026-07-15',
    dayType: 'work',
    shiftStart: '06:00',
    shiftEnd: '14:00',
    leaveHours: null,
    partialLeaveType: null,
    partialLeaveStart: null,
    partialLeaveEnd: null,
    ...overrides,
  };
}

function entryDay(overrides: Partial<DailyEntryRow> = {}): DailyEntryRow {
  return {
    date: '2026-07-10',
    startTime: '22:00',
    endTime: '06:00',
    ...overrides,
  } as DailyEntryRow;
}

describe('defaultShiftTimes', () => {
  it('uses the scheduled shift when the date is a work day', () => {
    const result = resolveDefaultShiftTimes({
      date: '2026-07-15',
      scheduleDays: [scheduleDay()],
      entryDays: [entryDay()],
    });

    expect(result).toEqual({ startTime: '06:00', endTime: '14:00' });
  });

  it('falls back to the most recent entry times when the date is a day off', () => {
    const result = resolveDefaultShiftTimes({
      date: '2026-07-15',
      scheduleDays: [scheduleDay({ dayType: 'off', shiftStart: null, shiftEnd: null })],
      entryDays: [
        entryDay({ date: '2026-07-08', startTime: '08:00', endTime: '16:00' }),
        entryDay({ date: '2026-07-12', startTime: '14:00', endTime: '22:00' }),
      ],
    });

    expect(result).toEqual({ startTime: '14:00', endTime: '22:00' });
  });

  it('skips entries without times and the entry for the chosen date itself', () => {
    const result = resolveDefaultShiftTimes({
      date: '2026-07-15',
      scheduleDays: [],
      entryDays: [
        entryDay({ date: '2026-07-15', startTime: '01:00', endTime: '02:00' }),
        entryDay({ date: '2026-07-14', startTime: null, endTime: null }),
        entryDay({ date: '2026-07-13', startTime: '07:00', endTime: '15:00' }),
      ],
    });

    expect(result).toEqual({ startTime: '07:00', endTime: '15:00' });
  });

  it('returns empty times when there is neither a schedule nor any entry', () => {
    const result = resolveDefaultShiftTimes({
      date: '2026-07-15',
      scheduleDays: undefined,
      entryDays: undefined,
    });

    expect(result).toEqual(EMPTY_SHIFT_TIMES);
  });

  it('replaces an empty value', () => {
    expect(shouldReplaceShiftTime('', '06:00')).toBe(true);
  });

  it('replaces a value that was auto-filled earlier', () => {
    expect(shouldReplaceShiftTime('06:00', '06:00')).toBe(true);
  });

  it('keeps a value the user typed', () => {
    expect(shouldReplaceShiftTime('07:30', '06:00')).toBe(false);
  });
});
