import { apiClient } from '@/shared/api/client';
import { AUTH_ROUTES } from '@/shared/config/apiRoutes';

export interface RegisterPayload {
  email: string;
  password: string;
  displayName?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function register(payload: RegisterPayload): Promise<void> {
  await apiClient.post(AUTH_ROUTES.REGISTER, payload);
}

export async function login(payload: LoginPayload): Promise<void> {
  await apiClient.post(AUTH_ROUTES.LOGIN, payload);
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  uid: string;
  token: string;
  newPassword: string;
}

export async function forgotPassword(payload: ForgotPasswordPayload): Promise<void> {
  await apiClient.post(AUTH_ROUTES.FORGOT_PASSWORD, payload);
}

export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  await apiClient.post(AUTH_ROUTES.RESET_PASSWORD, payload);
}
