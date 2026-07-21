import { apiClient } from '@/shared/api/client';
import { SETTINGS_ROUTES } from '../model/constants';
import type { UpdateSettingsDto, UserSettings } from '../model/types';

export async function getSettings(): Promise<UserSettings> {
  const { data } = await apiClient.get<UserSettings>(SETTINGS_ROUTES.ROOT);
  return data;
}

export async function updateSettings(
  dto: UpdateSettingsDto,
): Promise<UserSettings> {
  const { data } = await apiClient.put<UserSettings>(SETTINGS_ROUTES.ROOT, dto);
  return data;
}

export async function completeOnboarding(): Promise<{
  onboardingCompleted: true;
}> {
  const { data } = await apiClient.post<{ onboardingCompleted: true }>(
    SETTINGS_ROUTES.COMPLETE_ONBOARDING,
  );
  return data;
}
