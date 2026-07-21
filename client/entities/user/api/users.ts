import { apiClient } from '@/shared/api/client';
import { AUTH_ROUTES } from '@/shared/config/apiRoutes';
import { USER_ROUTES } from '../model/constants';
import type { CurrentUser } from '../model/types';

export async function getMe(): Promise<CurrentUser> {
  const { data } = await apiClient.get<CurrentUser>(USER_ROUTES.ME);
  return data;
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete(USER_ROUTES.ME);
}

export async function logout(): Promise<void> {
  await apiClient.post(AUTH_ROUTES.LOGOUT);
}
