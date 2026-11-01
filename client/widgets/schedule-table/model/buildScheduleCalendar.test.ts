import { describe, expect, it } from 'vitest';
import type { DailyEntryRow } from '@/entities/entry';
import type { ScheduleDay } from '@/entities/schedule';
import { buildScheduleCalendar } from './buildScheduleCalendar';

function entry(
  date: string,
  startTime: string,
  endTime: string,
  isDayOffWork = false,
): DailyEntryRow {
  return { date, startTime, endTime, isDayOffWork } as DailyEntryRow;
}

function plan(date: string, overrides: Partial<ScheduleDay> = {}): ScheduleDay {
  return {
    date,
    dayType: 'work',
    shiftStart: '18:00',
    shiftEnd: '02:00',
    leaveHours: null,
    partialLeaveType: null,
    partialLeaveStart: null,
    partialLeaveEnd: null,
    ...overrides,
  };
}

describe('buildScheduleCalendar', () => {
  it('starts the grid on Monday and has one cell per day', () => {
    const calendar = buildScheduleCalendar('2026-10', [], []);
    expect(calendar.leadingBlanks).toBe(3);
    expect(calendar.cells).toHaveLength(31);
  });

  it('shows the planned shift', () => {
    const { cells } = buildScheduleCalendar('2026-10', [plan('2026-10-05')], []);
    expect(cells[4]).toMatchObject({
      kind: 'work',
      shiftLabel: '18–02',
      isFromEntry: false,
    });
  });

  it('fills a day without a planned time from the entry', () => {
    const { cells } = buildScheduleCalendar(
      '2026-10',
      [plan('2026-10-05', { shiftStart: null, shiftEnd: null })],
      [entry('2026-10-05', '22:00', '06:00'), entry('2026-10-06', '19:00', '05:00')],
    );
    expect(cells[4]).toMatchObject({
      kind: 'work',
      shiftLabel: '22–06',
      isFromEntry: true,
    });
    expect(cells[5]).toMatchObject({
      kind: 'work',
      shiftLabel: '19–05',
      isFromEntry: true,
    });
  });

  it('keeps the planned time when the entry differs', () => {
    const { cells } = buildScheduleCalendar(
      '2026-10',
      [plan('2026-10-05')],
      [entry('2026-10-05', '18:00', '04:00')],
    );
    expect(cells[4].shiftLabel).toBe('18–02');
  });

  it('keeps a day off as a day off and flags work on it', () => {
    const { cells } = buildScheduleCalendar(
      '2026-10',
      [
        plan('2026-10-10', {
          dayType: 'off',
          shiftStart: null,
          shiftEnd: null,
        }),
      ],
      [entry('2026-10-10', '08:00', '16:00', true)],
    );
    expect(cells[9]).toMatchObject({ kind: 'off', isDayOffWork: true });
  });

  it('does not show leave days in the schedule', () => {
    const { cells } = buildScheduleCalendar(
      '2026-10',
      [
        plan('2026-10-12', {
          dayType: 'vacation',
          shiftStart: null,
          shiftEnd: null,
          leaveHours: 8,
        }),
      ],
      [],
    );
    expect(cells[11]).toMatchObject({ kind: 'none', shiftLabel: null });
  });
});
