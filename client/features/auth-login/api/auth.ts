import { apiClient } from '@/shared/api/client';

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
  await apiClient.post('/auth/register', payload);
}

export async function login(payload: LoginPayload): Promise<void> {
  await apiClient.post('/auth/login', payload);
}
