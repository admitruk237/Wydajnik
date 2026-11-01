import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveSchedule } from './schedule';
import { scheduleQueryKeyPrefix } from './useScheduleQuery';
import type { SaveScheduleDto } from '../model/types';

export function useSaveScheduleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SaveScheduleDto) => saveSchedule(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduleQueryKeyPrefix });
    },
  });
}
