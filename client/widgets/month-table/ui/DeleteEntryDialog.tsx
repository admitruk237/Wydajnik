'use client';

import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting: boolean;
}

export function DeleteEntryDialog({ open, onOpenChange, onConfirm, isDeleting }: Props) {
  const t = useTranslations('log');
  const tCommon = useTranslations('common');

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('deleteButton')}
      description={t('deleteConfirm')}
      cancelLabel={tCommon('cancel')}
      confirmLabel={tCommon('delete')}
      confirmVariant="destructive"
      isConfirming={isDeleting}
      onConfirm={onConfirm}
    />
  );
}
