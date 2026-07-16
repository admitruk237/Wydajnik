import { apiClient } from '@/shared/api/client';
import type {
  ContractSettings,
  CreateCustomBonusDto,
  CustomBonus,
  UpdateContractSettingsDto,
} from '../model/types';

export async function getContractSettings(): Promise<ContractSettings> {
  const { data } = await apiClient.get<ContractSettings>('/contract-settings');
  return data;
}

export async function updateContractSettings(
  dto: UpdateContractSettingsDto,
): Promise<ContractSettings> {
  const { data } = await apiClient.put<ContractSettings>(
    '/contract-settings',
    dto,
  );
  return data;
}

export async function createCustomBonus(
  dto: CreateCustomBonusDto,
): Promise<CustomBonus> {
  const { data } = await apiClient.post<CustomBonus>(
    '/contract-settings/bonuses',
    dto,
  );
  return data;
}

export async function deleteCustomBonus(id: string): Promise<void> {
  await apiClient.delete(`/contract-settings/bonuses/${id}`);
}
