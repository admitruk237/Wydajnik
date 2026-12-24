import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

interface Props {
  open: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}

export function UnsavedChangesDialog({ open, onKeepEditing, onDiscard }: Props) {
  const t = useTranslations('schedule');

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => !nextOpen && onKeepEditing()}
      title={t('unsavedChangesTitle')}
      description={t('unsavedChangesDescription')}
      cancelLabel={t('keepEditing')}
      cancelVariant="default"
      confirmLabel={t('closeWithoutSaving')}
      confirmVariant="outline"
      onConfirm={onDiscard}
    />
  );
}
