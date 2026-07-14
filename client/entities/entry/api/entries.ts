import { apiClient } from '@/shared/api/client';
import type { MonthResponse, UpsertEntryDto } from '../model/types';

export async function getMonth(month: string): Promise<MonthResponse> {
  const { data } = await apiClient.get<MonthResponse>('/entries', {
    params: { month },
  });
  return data;
}

export async function upsertEntry(dto: UpsertEntryDto) {
  const { data } = await apiClient.post('/entries', dto);
  return data;
}

export async function deleteEntry(id: string): Promise<void> {
  await apiClient.delete(`/entries/${id}`);
}
