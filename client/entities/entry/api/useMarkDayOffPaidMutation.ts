import { useMutation, useQueryClient } from '@tanstack/react-query';
import { markDayOffPaid } from './entries';
import { entriesQueryKeyPrefix } from './useMonthQuery';

export function useMarkDayOffPaidMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entryId: string) => markDayOffPaid(entryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: entriesQueryKeyPrefix });
    },
  });
}
