import type { DailyEntryRow } from '@/entities/entry';

export interface FirstStepsChecklist {
  hasEntry: boolean;
  hasSummary: boolean;
  hasSchedule: boolean;
}

export function buildFirstStepsChecklist(
  days: DailyEntryRow[],
  scheduleDayCount: number
): FirstStepsChecklist {
  return {
    hasEntry: days.some((day) => day.startTime !== null),
    hasSummary: days.some((day) => day.startTime === null),
    hasSchedule: scheduleDayCount > 0,
  };
}

export function isFirstStepsVisible(
  checklist: FirstStepsChecklist,
  isDismissed: boolean,
  isNewUser: boolean
): boolean {
  return isNewUser && !checklist.hasEntry && !isDismissed;
}
