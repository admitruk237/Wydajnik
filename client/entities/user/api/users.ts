import { apiClient } from '@/shared/api/client';
import type { CurrentUser } from '../model/types';

export async function getMe(): Promise<CurrentUser> {
  const { data } = await apiClient.get<CurrentUser>('/users/me');
  return data;
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete('/users/me');
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}
