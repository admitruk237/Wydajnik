import { describe, expect, it } from 'vitest';
import type { DailyEntryRow } from '@/entities/entry';
import { buildFirstStepsChecklist, isFirstStepsVisible } from './checklist';

function dayRow(startTime: string | null): DailyEntryRow {
  return { date: '2026-10-01', startTime } as DailyEntryRow;
}

describe('first steps checklist', () => {
  it('marks nothing done for an empty month', () => {
    expect(buildFirstStepsChecklist([], 0)).toEqual({
      hasEntry: false,
      hasSummary: false,
      hasSchedule: false,
    });
  });

  it('treats a row with times as an entry and a row without times as a summary', () => {
    expect(buildFirstStepsChecklist([dayRow('06:00'), dayRow(null)], 0)).toMatchObject({
      hasEntry: true,
      hasSummary: true,
    });
  });

  it('marks the schedule done when the month has schedule days', () => {
    expect(buildFirstStepsChecklist([], 3).hasSchedule).toBe(true);
  });

  it('is visible until an entry exists', () => {
    expect(isFirstStepsVisible(buildFirstStepsChecklist([dayRow(null)], 0), false, true)).toBe(
      true
    );
    expect(isFirstStepsVisible(buildFirstStepsChecklist([dayRow('06:00')], 0), false, true)).toBe(
      false
    );
  });

  it('is hidden once dismissed', () => {
    expect(isFirstStepsVisible(buildFirstStepsChecklist([], 0), true, true)).toBe(false);
  });
  it('stays hidden for a returning user whose current month is still empty', () => {
    expect(isFirstStepsVisible(buildFirstStepsChecklist([], 0), false, false)).toBe(false);
  });
});
