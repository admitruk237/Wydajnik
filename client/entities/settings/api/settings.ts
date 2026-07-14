import { apiClient } from '@/shared/api/client';
import type { UpdateSettingsDto, UserSettings } from '../model/types';

export async function getSettings(): Promise<UserSettings> {
  const { data } = await apiClient.get<UserSettings>('/settings');
  return data;
}

export async function updateSettings(
  dto: UpdateSettingsDto,
): Promise<UserSettings> {
  const { data } = await apiClient.put<UserSettings>('/settings', dto);
  return data;
}

export async function completeOnboarding(): Promise<{
  onboardingCompleted: true;
}> {
  const { data } = await apiClient.post<{ onboardingCompleted: true }>(
    '/settings/complete-onboarding',
  );
  return data;
}
