import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateContractSettings } from './contract-settings';
import { contractSettingsQueryKey } from './useContractSettingsQuery';
import type { ContractSettings, UpdateContractSettingsDto } from '../model/types';

export function useUpdateContractSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateContractSettingsDto) => updateContractSettings(dto),
    onSuccess: (settings: ContractSettings) => {
      queryClient.setQueryData(contractSettingsQueryKey, settings);
    },
  });
}
