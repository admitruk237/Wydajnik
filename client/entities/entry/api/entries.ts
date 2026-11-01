import { apiClient } from '@/shared/api/client';
import { ENTRY_ROUTES } from '../model/constants';
import type {
  MonthResponse,
  UpsertEntryDto,
  CreateSummaryEntryDto,
  CreateSummaryEntryResult,
  DayOffPayoutResult,
} from '../model/types';

export async function getMonth(month: string): Promise<MonthResponse> {
  const { data } = await apiClient.get<MonthResponse>(ENTRY_ROUTES.ROOT, {
    params: { month },
  });
  return data;
}

export async function upsertEntry(dto: UpsertEntryDto) {
  const { data } = await apiClient.post(ENTRY_ROUTES.ROOT, dto);
  return data;
}

export async function deleteEntry(id: string): Promise<void> {
  await apiClient.delete(ENTRY_ROUTES.BY_ID(id));
}

export async function createSummaryEntry(
  dto: CreateSummaryEntryDto
): Promise<CreateSummaryEntryResult> {
  const { data } = await apiClient.post<CreateSummaryEntryResult>(ENTRY_ROUTES.SUMMARY, dto);
  return data;
}

export async function markDayOffPaid(entryId: string): Promise<DayOffPayoutResult> {
  const { data } = await apiClient.post<DayOffPayoutResult>(ENTRY_ROUTES.DAY_OFF_PAYOUT(entryId));
  return data;
}
