import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSummaryEntry } from './entries';
import { entriesQueryKey } from './useMonthQuery';
import { currentMonthString } from '../model/month';
import type { CreateSummaryEntryDto } from '../model/types';

export function useCreateSummaryEntryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateSummaryEntryDto) => createSummaryEntry(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: entriesQueryKey(currentMonthString(new Date())),
      });
    },
  });
}
