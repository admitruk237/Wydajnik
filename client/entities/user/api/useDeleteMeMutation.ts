import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteMe } from './users';
import { meQueryKey } from './useMeQuery';
import type { CurrentUser } from '../model/types';

export function useDeleteMeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteMe,
    onSuccess: () => {
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, null);
    },
  });
}
