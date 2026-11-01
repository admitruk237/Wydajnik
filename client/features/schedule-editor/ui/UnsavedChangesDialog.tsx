import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';

interface Props {
  open: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}

export function UnsavedChangesDialog({ open, onKeepEditing, onDiscard }: Props) {
  const t = useTranslations('schedule');

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onKeepEditing()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('unsavedChangesTitle')}</DialogTitle>
          <DialogDescription>{t('unsavedChangesDescription')}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" onClick={onKeepEditing}>
            {t('keepEditing')}
          </Button>
          <Button type="button" variant="outline" onClick={onDiscard}>
            {t('closeWithoutSaving')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
