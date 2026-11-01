import { apiClient } from '@/shared/api/client';
import { SCHEDULE_ROUTES } from '../model/constants';
import type { SaveScheduleDto, ScheduleResponse } from '../model/types';

export async function getSchedule(month: string): Promise<ScheduleResponse> {
  const { data } = await apiClient.get<ScheduleResponse>(SCHEDULE_ROUTES.ROOT, {
    params: { month },
  });
  return data;
}

export async function saveSchedule(dto: SaveScheduleDto): Promise<ScheduleResponse> {
  const { data } = await apiClient.put<ScheduleResponse>(SCHEDULE_ROUTES.ROOT, dto);
  return data;
}

export async function deleteScheduleDay(date: string): Promise<void> {
  await apiClient.delete(SCHEDULE_ROUTES.BY_DATE(date));
}
