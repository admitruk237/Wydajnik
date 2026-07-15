import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateSettings } from './settings';
import { settingsQueryKey } from './useSettingsQuery';
import type { UpdateSettingsDto, UserSettings } from '../model/types';

export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateSettingsDto) => updateSettings(dto),
    onSuccess: (settings: UserSettings) => {
      queryClient.setQueryData(settingsQueryKey, settings);
    },
  });
}
