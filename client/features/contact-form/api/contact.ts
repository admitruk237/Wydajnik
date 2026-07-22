import { apiClient } from '@/shared/api/client';
import { CONTACT_ROUTES } from '@/shared/config/apiRoutes';

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

export async function sendContactMessage(payload: ContactPayload): Promise<void> {
  await apiClient.post(CONTACT_ROUTES.SEND, payload);
}
