import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteCustomBonus } from './contract-settings';
import { contractSettingsQueryKey } from './useContractSettingsQuery';

export function useDeleteCustomBonusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCustomBonus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractSettingsQueryKey });
    },
  });
}
