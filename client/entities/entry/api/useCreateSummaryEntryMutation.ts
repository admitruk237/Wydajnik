import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSummaryEntry } from './entries';
import { entriesQueryKey } from './useMonthQuery';
import type { CreateSummaryEntryDto } from '../model/types';

export function useCreateSummaryEntryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateSummaryEntryDto) => createSummaryEntry(dto),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: entriesQueryKey(result.date.slice(0, 7)),
      });
    },
  });
}
