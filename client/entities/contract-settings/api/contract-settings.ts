import { apiClient } from '@/shared/api/client';
import { CONTRACT_SETTINGS_ROUTES } from '../model/constants';
import type {
  ContractSettings,
  CreateCustomBonusDto,
  CustomBonus,
  UpdateContractSettingsDto,
} from '../model/types';

export async function getContractSettings(): Promise<ContractSettings> {
  const { data } = await apiClient.get<ContractSettings>(CONTRACT_SETTINGS_ROUTES.ROOT);
  return data;
}

export async function updateContractSettings(
  dto: UpdateContractSettingsDto,
): Promise<ContractSettings> {
  const { data } = await apiClient.put<ContractSettings>(
    CONTRACT_SETTINGS_ROUTES.ROOT,
    dto,
  );
  return data;
}

export async function createCustomBonus(
  dto: CreateCustomBonusDto,
): Promise<CustomBonus> {
  const { data } = await apiClient.post<CustomBonus>(
    CONTRACT_SETTINGS_ROUTES.BONUSES,
    dto,
  );
  return data;
}

export async function deleteCustomBonus(id: string): Promise<void> {
  await apiClient.delete(CONTRACT_SETTINGS_ROUTES.BONUS_BY_ID(id));
}
