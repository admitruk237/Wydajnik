import { useQuery } from '@tanstack/react-query';
import { getMonth } from './entries';

export const entriesQueryKeyPrefix = ['entries'] as const;

export function entriesQueryKey(month: string) {
  return [...entriesQueryKeyPrefix, month] as const;
}

export function useMonthQuery(month: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: entriesQueryKey(month),
    queryFn: () => getMonth(month),
    enabled: options.enabled ?? true,
  });
}
