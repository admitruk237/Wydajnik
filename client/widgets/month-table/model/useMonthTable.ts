'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useDeleteEntryMutation } from '@/entities/entry';

interface UseMonthTableReturn {
  pendingDeleteId: string | null;
  isDeleting: boolean;
  handleDeleteRequest: (id: string) => void;
  handleDeleteDialogChange: (open: boolean) => void;
  handleDeleteConfirm: () => Promise<void>;
}

export function useMonthTable(): UseMonthTableReturn {
  const t = useTranslations('log');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const deleteEntryMutation = useDeleteEntryMutation();

  const handleDeleteRequest = useCallback((id: string) => {
    setPendingDeleteId(id);
  }, []);

  function handleDeleteDialogChange(open: boolean) {
    if (!open) setPendingDeleteId(null);
  }

  async function handleDeleteConfirm() {
    if (!pendingDeleteId) return;

    try {
      await deleteEntryMutation.mutateAsync(pendingDeleteId);
      toast.success(t('deleteSuccess'));
      setPendingDeleteId(null);
    } catch {
      toast.error(t('deleteError'));
    }
  }

  return {
    pendingDeleteId,
    isDeleting: deleteEntryMutation.isPending,
    handleDeleteRequest,
    handleDeleteDialogChange,
    handleDeleteConfirm,
  };
}
