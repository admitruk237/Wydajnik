import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logout } from './users';
import { meQueryKey } from './useMeQuery';
import type { CurrentUser } from '../model/types';

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, null);
    },
  });
}
