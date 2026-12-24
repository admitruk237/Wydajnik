import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getMe, meQueryKey, type CurrentUser } from '@/entities/user';

export function useFetchCurrentUser(): () => Promise<CurrentUser> {
  const queryClient = useQueryClient();

  return useCallback(
    () => queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe, staleTime: 0 }),
    [queryClient]
  );
}
