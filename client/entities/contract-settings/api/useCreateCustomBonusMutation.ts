import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCustomBonus } from './contract-settings';
import { contractSettingsQueryKey } from './useContractSettingsQuery';
import type { CreateCustomBonusDto } from '../model/types';

export function useCreateCustomBonusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateCustomBonusDto) => createCustomBonus(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractSettingsQueryKey });
    },
  });
}
