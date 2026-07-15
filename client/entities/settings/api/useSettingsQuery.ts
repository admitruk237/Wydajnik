import { useQuery } from '@tanstack/react-query';
import { getSettings } from './settings';

export const settingsQueryKey = ['settings'] as const;

export function useSettingsQuery(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: settingsQueryKey,
    queryFn: getSettings,
    enabled: options.enabled ?? true,
  });
}
