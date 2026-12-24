import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteEntry } from './entries';
import { entriesQueryKeyPrefix } from './useMonthQuery';

export function useDeleteEntryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: entriesQueryKeyPrefix });
    },
  });
}
