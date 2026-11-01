import { describe, it, expect } from 'vitest';
import type { ScheduleDay } from '@/entities/schedule';
import {
  buildMonthGrid,
  clearMonth,
  applyMode,
  diffDrafts,
  draftFromDays,
  fillWeekdays,
  isDraftEqual,
  isDraftValid,
  setLeaveHours,
  setShiftTime,
} from './scheduleDraft';

const DEFAULT_SHIFT = { start: '08:00', end: '16:00' };

const WORK_DAY: ScheduleDay = {
  date: '2026-07-06',
  dayType: 'work',
  shiftStart: '08:00',
  shiftEnd: '16:00',
  leaveHours: null,
};

const OFF_DAY: ScheduleDay = {
  date: '2026-07-07',
  dayType: 'off',
  shiftStart: null,
  shiftEnd: null,
  leaveHours: null,
};

describe('scheduleDraft', () => {
  it('marks empty days as work days with the default shift', () => {
    const next = applyMode({}, ['2026-07-06'], 'work', DEFAULT_SHIFT);
    expect(next['2026-07-06']).toEqual(WORK_DAY);
  });

  it('keeps a customised work day when applying work mode', () => {
    const custom: ScheduleDay = { ...WORK_DAY, shiftEnd: '18:00' };
    const next = applyMode({ [custom.date]: custom }, [custom.date], 'work', DEFAULT_SHIFT);
    expect(next[custom.date]).toEqual(custom);
  });

  it('turns a work day into an off day without times', () => {
    const next = applyMode({ [WORK_DAY.date]: WORK_DAY }, [WORK_DAY.date], 'off', DEFAULT_SHIFT);
    expect(next[WORK_DAY.date]).toEqual({
      ...WORK_DAY,
      dayType: 'off',
      shiftStart: null,
      shiftEnd: null,
    });
  });

  it('removes only the given days in clear mode', () => {
    const draft = { [WORK_DAY.date]: WORK_DAY, [OFF_DAY.date]: OFF_DAY };
    const next = applyMode(draft, [OFF_DAY.date], 'clear', DEFAULT_SHIFT);
    expect(Object.keys(next)).toEqual([WORK_DAY.date]);
  });

  it('applies a mode to several days at once', () => {
    const next = applyMode({}, ['2026-07-06', '2026-07-07'], 'off', DEFAULT_SHIFT);
    expect(Object.keys(next)).toEqual(['2026-07-06', '2026-07-07']);
  });

  it('compares drafts by content', () => {
    expect(isDraftEqual({ [WORK_DAY.date]: WORK_DAY }, { [WORK_DAY.date]: { ...WORK_DAY } })).toBe(
      true
    );
    expect(isDraftEqual({ [WORK_DAY.date]: WORK_DAY }, { [OFF_DAY.date]: OFF_DAY })).toBe(false);
    expect(isDraftEqual({ [WORK_DAY.date]: WORK_DAY }, {})).toBe(false);
  });

  it('fills Monday to Friday and leaves weekends empty', () => {
    const next = fillWeekdays({}, '2026-07', DEFAULT_SHIFT);
    const workDates = Object.keys(next);
    expect(workDates).toHaveLength(23);
    expect(next['2026-07-04']).toBeUndefined();
    expect(next['2026-07-05']).toBeUndefined();
    expect(next['2026-07-06']).toEqual(WORK_DAY);
  });

  it('keeps an overridden work day when filling weekdays', () => {
    const custom: ScheduleDay = {
      ...WORK_DAY,
      shiftStart: '18:00',
      shiftEnd: '02:00',
    };
    const next = fillWeekdays({ [custom.date]: custom }, '2026-07', DEFAULT_SHIFT);
    expect(next[custom.date]).toEqual(custom);
  });

  it('turns a weekday off day into a work day when filling', () => {
    const next = fillWeekdays({ [OFF_DAY.date]: OFF_DAY }, '2026-07', DEFAULT_SHIFT);
    expect(next[OFF_DAY.date].dayType).toBe('work');
  });

  it('clears only the given month', () => {
    const otherMonth: ScheduleDay = { ...WORK_DAY, date: '2026-08-03' };
    const next = clearMonth(
      { [WORK_DAY.date]: WORK_DAY, [otherMonth.date]: otherMonth },
      '2026-07'
    );
    expect(Object.keys(next)).toEqual(['2026-08-03']);
  });

  it('builds a Monday-first grid with leading blanks', () => {
    const grid = buildMonthGrid('2026-07');
    expect(grid.slice(0, 3)).toEqual([null, null, '2026-07-01']);
    expect(grid).toHaveLength(2 + 31);
  });

  it('diffs into upserts for new and changed days and deletes for cleared days', () => {
    const initial = draftFromDays([WORK_DAY, OFF_DAY]);
    const current = {
      [WORK_DAY.date]: { ...WORK_DAY, shiftEnd: '17:00' },
      '2026-07-08': { ...WORK_DAY, date: '2026-07-08' },
    };
    const { upserts, deletes } = diffDrafts(initial, current);
    expect(upserts.map((day) => day.date)).toEqual(['2026-07-06', '2026-07-08']);
    expect(deletes).toEqual([OFF_DAY.date]);
  });

  it('reports no changes for an untouched draft', () => {
    const initial = draftFromDays([WORK_DAY, OFF_DAY]);
    expect(diffDrafts(initial, { ...initial })).toEqual({
      upserts: [],
      deletes: [],
    });
  });

  it('overrides the shift time of a work day only', () => {
    const draft = { [WORK_DAY.date]: WORK_DAY, [OFF_DAY.date]: OFF_DAY };
    const edited = setShiftTime(draft, WORK_DAY.date, 'shiftEnd', '18:30');
    expect(edited[WORK_DAY.date].shiftEnd).toBe('18:30');
    expect(setShiftTime(draft, OFF_DAY.date, 'shiftEnd', '18:30')).toBe(draft);
  });

  it('rejects incomplete or identical shift times', () => {
    expect(isDraftValid({ [WORK_DAY.date]: { ...WORK_DAY, shiftEnd: '1' } })).toBe(false);
    expect(isDraftValid({ [WORK_DAY.date]: { ...WORK_DAY, shiftEnd: '08:00' } })).toBe(false);
    expect(isDraftValid({ [WORK_DAY.date]: WORK_DAY, [OFF_DAY.date]: OFF_DAY })).toBe(true);
  });

  it('marks vacation and childcare days with default hours and no shift', () => {
    const next = applyMode({}, ['2026-07-06'], 'vacation', DEFAULT_SHIFT);
    expect(next['2026-07-06']).toEqual({
      date: '2026-07-06',
      dayType: 'vacation',
      shiftStart: null,
      shiftEnd: null,
      leaveHours: 8,
    });
    expect(applyMode({}, ['2026-07-06'], 'childcare', DEFAULT_SHIFT)['2026-07-06'].leaveHours).toBe(8);
  });

  it('marks sick days without hours', () => {
    const next = applyMode({ [WORK_DAY.date]: WORK_DAY }, [WORK_DAY.date], 'sick', DEFAULT_SHIFT);
    expect(next[WORK_DAY.date]).toMatchObject({ dayType: 'sick', shiftStart: null, leaveHours: null });
  });

  it('keeps edited leave hours when the same leave mode is applied again', () => {
    const edited = setLeaveHours(applyMode({}, ['2026-07-06'], 'vacation', DEFAULT_SHIFT), '2026-07-06', 5);
    expect(applyMode(edited, ['2026-07-06'], 'vacation', DEFAULT_SHIFT)['2026-07-06'].leaveHours).toBe(5);
  });

  it('edits leave hours on leave days only', () => {
    const draft = { [WORK_DAY.date]: WORK_DAY };
    expect(setLeaveHours(draft, WORK_DAY.date, 4)).toBe(draft);
  });

  it('validates leave hours bounds', () => {
    const vacation = applyMode({}, ['2026-07-06'], 'vacation', DEFAULT_SHIFT);
    expect(isDraftValid(vacation)).toBe(true);
    expect(isDraftValid(setLeaveHours(vacation, '2026-07-06', 0))).toBe(false);
    expect(isDraftValid(setLeaveHours(vacation, '2026-07-06', 25))).toBe(false);
    expect(isDraftValid(setLeaveHours(vacation, '2026-07-06', null))).toBe(false);
  });

  it('detects leave hour changes in the diff', () => {
    const initial = applyMode({}, ['2026-07-06'], 'vacation', DEFAULT_SHIFT);
    const current = setLeaveHours(initial, '2026-07-06', 6);
    expect(diffDrafts(initial, current).upserts).toHaveLength(1);
  });
});
