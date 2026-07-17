import { useQuery } from '@tanstack/react-query';
import { getContractSettings } from './contract-settings';

export const contractSettingsQueryKey = ['contract-settings'] as const;

export function useContractSettingsQuery(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: contractSettingsQueryKey,
    queryFn: getContractSettings,
    enabled: options.enabled ?? true,
  });
}
