import { useMutation, useQueryClient } from '@tanstack/react-query';
import { upsertEntry } from './entries';
import { entriesQueryKey } from './useMonthQuery';
import type { UpsertEntryDto } from '../model/types';

export function useUpsertEntryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertEntryDto) => upsertEntry(dto),
    onSuccess: (_, dto) => {
      queryClient.invalidateQueries({
        queryKey: entriesQueryKey(dto.date.slice(0, 7)),
      });
    },
  });
}
