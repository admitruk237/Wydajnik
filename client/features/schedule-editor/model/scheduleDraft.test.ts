import { describe, expect, it } from 'vitest';
import type { ScheduleDay } from '@/entities/schedule';
import {
  applyBrush,
  buildMonthGrid,
  clearMonth,
  collectShiftStamps,
  diffDrafts,
  draftFromDays,
  fillWeekdays,
  isDraftEqual,
  isDraftValid,
  type ScheduleBrush,
} from './scheduleDraft';

const EVENING: ScheduleBrush = { kind: 'shift', start: '18:00', end: '02:00' };
const NIGHT: ScheduleBrush = { kind: 'shift', start: '22:00', end: '06:00' };

function work(date: string, shiftStart: string | null, shiftEnd: string | null): ScheduleDay {
  return {
    date,
    dayType: 'work',
    shiftStart,
    shiftEnd,
    leaveHours: null,
    partialLeaveType: null,
    partialLeaveStart: null,
    partialLeaveEnd: null,
  };
}

const VACATION: ScheduleDay = {
  date: '2026-07-08',
  dayType: 'vacation',
  shiftStart: null,
  shiftEnd: null,
  leaveHours: 8,
  partialLeaveType: null,
  partialLeaveStart: null,
  partialLeaveEnd: null,
};

describe('scheduleDraft', () => {
  it('paints days with the chosen shift', () => {
    const next = applyBrush({}, ['2026-07-06', '2026-07-07'], EVENING);
    expect(next['2026-07-06']).toEqual(work('2026-07-06', '18:00', '02:00'));
    expect(next['2026-07-07']).toEqual(work('2026-07-07', '18:00', '02:00'));
  });

  it('replaces one shift with another so weeks can differ', () => {
    const draft = applyBrush({}, ['2026-07-06'], EVENING);
    const next = applyBrush(draft, ['2026-07-06'], NIGHT);
    expect(next['2026-07-06']).toEqual(work('2026-07-06', '22:00', '06:00'));
  });

  it('marks a work day without times', () => {
    const next = applyBrush({}, ['2026-07-06'], { kind: 'work' });
    expect(next['2026-07-06']).toEqual(work('2026-07-06', null, null));
  });

  it('turns a work day into a day off and clears days', () => {
    const draft = applyBrush({}, ['2026-07-06', '2026-07-07'], EVENING);
    const off = applyBrush(draft, ['2026-07-06'], { kind: 'off' });
    expect(off['2026-07-06'].dayType).toBe('off');
    expect(off['2026-07-06'].shiftStart).toBeNull();
    const cleared = applyBrush(off, ['2026-07-07'], { kind: 'clear' });
    expect(Object.keys(cleared)).toEqual(['2026-07-06']);
  });

  it('never paints over leave days', () => {
    const draft = draftFromDays([VACATION]);
    expect(applyBrush(draft, [VACATION.date], EVENING)[VACATION.date]).toEqual(VACATION);
    expect(applyBrush(draft, [VACATION.date], { kind: 'clear' })[VACATION.date]).toEqual(VACATION);
  });

  it('fills Monday to Friday with the chosen shift, skipping leave', () => {
    const next = fillWeekdays(draftFromDays([VACATION]), '2026-07', NIGHT);
    expect(next['2026-07-06']).toEqual(work('2026-07-06', '22:00', '06:00'));
    expect(next['2026-07-04']).toBeUndefined();
    expect(next[VACATION.date]).toEqual(VACATION);
  });

  it('clears the month but keeps leave days', () => {
    const draft = applyBrush(draftFromDays([VACATION]), ['2026-07-06'], EVENING);
    expect(Object.keys(clearMonth(draft, '2026-07'))).toEqual([VACATION.date]);
  });

  it('collects the shifts already used, most frequent first', () => {
    const stamps = collectShiftStamps([
      work('2026-07-06', '22:00', '06:00'),
      work('2026-07-07', '18:00', '02:00'),
      work('2026-07-08', '18:00', '02:00'),
      work('2026-07-09', null, null),
    ]);
    expect(stamps).toEqual([
      { start: '18:00', end: '02:00' },
      { start: '22:00', end: '06:00' },
    ]);
  });

  it('requires times only when they are mandatory', () => {
    const draft = draftFromDays([work('2026-07-06', null, null)]);
    expect(isDraftValid(draft, true)).toBe(false);
    expect(isDraftValid(draft, false)).toBe(true);
    expect(isDraftValid(draftFromDays([work('2026-07-06', '08:00', '08:00')]), false)).toBe(false);
  });

  it('diffs drafts into upserts and deletes', () => {
    const initial = draftFromDays([work('2026-07-06', '18:00', '02:00')]);
    const current = applyBrush(
      applyBrush(initial, ['2026-07-06'], { kind: 'clear' }),
      ['2026-07-07'],
      NIGHT
    );
    expect(diffDrafts(initial, current)).toEqual({
      upserts: [work('2026-07-07', '22:00', '06:00')],
      deletes: ['2026-07-06'],
    });
    expect(isDraftEqual(initial, initial)).toBe(true);
  });

  it('starts the grid on Monday', () => {
    expect(buildMonthGrid('2026-07').slice(0, 3)).toEqual([null, null, '2026-07-01']);
  });
});
