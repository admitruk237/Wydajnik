'use client';

import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { formatNumber } from '@/shared/lib/format';
import type { EntryFormOutput } from '../model/schema';

interface Props {
  value: EntryFormOutput | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SuspiciousValueDialog({ value, onCancel, onConfirm }: Props) {
  const t = useTranslations('log');
  const tCommon = useTranslations('common');

  return (
    <Dialog open={value !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('suspiciousPointsConfirmTitle')}</DialogTitle>
          <DialogDescription>
            {value &&
              t('suspiciousPointsConfirmDescription', {
                value: formatNumber(value.totalValue),
              })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {tCommon('no')}
          </Button>
          <Button onClick={onConfirm}>{tCommon('yes')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
