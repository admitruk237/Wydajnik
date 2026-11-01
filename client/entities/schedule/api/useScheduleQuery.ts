import { useQuery } from '@tanstack/react-query';
import { getSchedule } from './schedule';

export const scheduleQueryKeyPrefix = ['schedule'] as const;

export function scheduleQueryKey(month: string) {
  return [...scheduleQueryKeyPrefix, month] as const;
}

export function useScheduleQuery(month: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: scheduleQueryKey(month),
    queryFn: () => getSchedule(month),
    enabled: options.enabled ?? true,
  });
}
