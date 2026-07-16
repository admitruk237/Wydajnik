import { useCallback } from 'react';
import {
  useContractSettingsQuery,
  useCreateCustomBonusMutation,
  useDeleteCustomBonusMutation,
  type CustomBonus,
} from '@/entities/contract-settings';

interface UseCustomBonusesResult {
  bonuses: CustomBonus[];
  addBonus: (name: string, amount: number) => void;
  removeBonus: (id: string) => void;
  isAdding: boolean;
}

export function useCustomBonuses(): UseCustomBonusesResult {
  const contractSettingsQuery = useContractSettingsQuery();
  const createMutation = useCreateCustomBonusMutation();
  const deleteMutation = useDeleteCustomBonusMutation();

  const addBonus = useCallback(
    (name: string, amount: number) => {
      createMutation.mutate({ name: name.trim(), amount });
    },
    [createMutation],
  );

  const removeBonus = useCallback(
    (id: string) => {
      deleteMutation.mutate(id);
    },
    [deleteMutation],
  );

  return {
    bonuses: contractSettingsQuery.data?.customBonuses ?? [],
    addBonus,
    removeBonus,
    isAdding: createMutation.isPending,
  };
}
