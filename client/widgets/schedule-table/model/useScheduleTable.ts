import { useMemo } from 'react';
import { useScheduleQuery } from '@/entities/schedule';
import type { DailyEntryRow } from '@/entities/entry';
import { buildScheduleColumns, isLeaveDayType, type ScheduleColumn } from './buildScheduleRows';

interface UseScheduleTableResult {
  columns: ScheduleColumn[];
  hasSchedule: boolean;
  hasLeave: boolean;
  isFetchingSchedule: boolean;
}

export function useScheduleTable(month: string, entries: DailyEntryRow[]): UseScheduleTableResult {
  const scheduleQuery = useScheduleQuery(month);
  const scheduleDays = scheduleQuery.data?.days;

  const columns = useMemo(
    () => buildScheduleColumns(month, scheduleDays ?? [], entries),
    [month, scheduleDays, entries],
  );

  return {
    columns,
    hasSchedule: (scheduleDays?.length ?? 0) > 0,
    hasLeave: columns.some((column) => isLeaveDayType(column.dayType)),
    isFetchingSchedule: scheduleQuery.isPending,
  };
}
