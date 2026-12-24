import { isAxiosError } from 'axios';
import { apiClient, UNAUTHORIZED_STATUS } from '@/shared/api/client';
import { AUTH_ROUTES } from '@/shared/config/apiRoutes';
import { USER_ROUTES } from '../model/constants';
import { rememberSession } from '../model/sessionHint';
import type { CurrentUser } from '../model/types';

export async function getMe(): Promise<CurrentUser> {
  try {
    const { data } = await apiClient.get<CurrentUser>(USER_ROUTES.ME);
    rememberSession(data);
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === UNAUTHORIZED_STATUS) {
      rememberSession(null);
    }
    throw error;
  }
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete(USER_ROUTES.ME);
  rememberSession(null);
}

export async function logout(): Promise<void> {
  await apiClient.post(AUTH_ROUTES.LOGOUT);
  rememberSession(null);
}
