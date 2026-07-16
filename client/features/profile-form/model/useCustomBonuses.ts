import { useCallback } from 'react';
import {
  useContractSettingsQuery,
  useCreateCustomBonusMutation,
  useDeleteCustomBonusMutation,
  type CustomBonus,
} from '@/entities/contract-settings';

interface UseCustomBonusesResult {
  bonuses: CustomBonus[];
  addBonus: (name: string, amount: number) => Promise<void>;
  removeBonus: (id: string) => Promise<void>;
  isAdding: boolean;
  isDeleting: boolean;
}

export function useCustomBonuses(): UseCustomBonusesResult {
  const contractSettingsQuery = useContractSettingsQuery();
  const createMutation = useCreateCustomBonusMutation();
  const deleteMutation = useDeleteCustomBonusMutation();

  const addBonus = useCallback(
    async (name: string, amount: number) => {
      await createMutation.mutateAsync({ name: name.trim(), amount });
    },
    [createMutation],
  );

  const removeBonus = useCallback(
    async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    [deleteMutation],
  );

  return {
    bonuses: contractSettingsQuery.data?.customBonuses ?? [],
    addBonus,
    removeBonus,
    isAdding: createMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
