import { describe, it, expect } from 'vitest';
import type { DailyEntryRow } from '@/entities/entry';
import { buildScheduleColumns, isLeaveDayType } from './buildScheduleRows';

const ENTRY = {
  date: '2026-10-05',
  startTime: '18:00',
  endTime: '04:00',
  hoursWorked: 10,
  overtimeDayHours: 0,
  overtimeNightHours: 2,
  isDayOffWork: false,
} as DailyEntryRow;

describe('buildScheduleColumns', () => {
  it('returns one column per day of the month, Monday-first weekdays', () => {
    const columns = buildScheduleColumns('2026-10', [], []);
    expect(columns).toHaveLength(31);
    expect(columns[0]).toMatchObject({ date: '2026-10-01', dayOfMonth: 1, mondayFirstWeekday: 3, dayType: null });
  });

  it('joins the planned shift with the actual entry and overtime', () => {
    const columns = buildScheduleColumns(
      '2026-10',
      [{ date: '2026-10-05', dayType: 'work', shiftStart: '18:00', shiftEnd: '02:30', leaveHours: null }],
      [ENTRY],
    );
    expect(columns[4]).toMatchObject({
      dayType: 'work',
      plannedStart: '18',
      plannedEnd: '02:30',
      hoursWorked: 10,
      overtimeHours: 2,
    });
  });

  it('marks a scheduled day off without an entry as empty actual time', () => {
    const columns = buildScheduleColumns(
      '2026-10',
      [{ date: '2026-10-10', dayType: 'off', shiftStart: null, shiftEnd: null, leaveHours: null }],
      [ENTRY],
    );
    expect(columns[9]).toMatchObject({ dayType: 'off', plannedStart: null, hoursWorked: null, isDayOffWork: false });
  });

  it('carries leave type and hours for leave days', () => {
    const columns = buildScheduleColumns(
      '2026-10',
      [
        { date: '2026-10-12', dayType: 'vacation', shiftStart: null, shiftEnd: null, leaveHours: 8 },
        { date: '2026-10-13', dayType: 'sick', shiftStart: null, shiftEnd: null, leaveHours: null },
      ],
      [],
    );
    expect(columns[11]).toMatchObject({ dayType: 'vacation', leaveHours: 8, plannedStart: null });
    expect(columns[12]).toMatchObject({ dayType: 'sick', leaveHours: null });
  });

  it('recognises leave day types', () => {
    expect(isLeaveDayType('childcare')).toBe(true);
    expect(isLeaveDayType('work')).toBe(false);
    expect(isLeaveDayType(null)).toBe(false);
  });
});
