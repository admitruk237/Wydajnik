import { useMemo } from 'react';
import { useScheduleQuery } from '@/entities/schedule';
import type { DailyEntryRow } from '@/entities/entry';
import { buildScheduleCalendar, type ScheduleCalendar } from './buildScheduleCalendar';

interface UseScheduleTableResult {
  calendar: ScheduleCalendar;
  hasSchedule: boolean;
  isFetchingSchedule: boolean;
}

export function useScheduleTable(month: string, entries: DailyEntryRow[]): UseScheduleTableResult {
  const scheduleQuery = useScheduleQuery(month);
  const scheduleDays = scheduleQuery.data?.days;

  const calendar = useMemo(
    () => buildScheduleCalendar(month, scheduleDays ?? [], entries),
    [month, scheduleDays, entries],
  );

  return {
    calendar,
    hasSchedule: (scheduleDays ?? []).some(
      (day) => day.dayType === 'work' || day.dayType === 'off',
    ),
    isFetchingSchedule: scheduleQuery.isPending,
  };
}
