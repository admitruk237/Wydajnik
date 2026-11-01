import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteScheduleDay } from './schedule';
import { scheduleQueryKeyPrefix } from './useScheduleQuery';

export function useDeleteScheduleDayMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (date: string) => deleteScheduleDay(date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduleQueryKeyPrefix });
    },
  });
}
