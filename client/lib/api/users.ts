import { apiClient } from './client';
import type { CurrentUser } from '@/lib/types';

export async function getMe(): Promise<CurrentUser> {
  const { data } = await apiClient.get<CurrentUser>('/users/me');
  return data;
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete('/users/me');
}
