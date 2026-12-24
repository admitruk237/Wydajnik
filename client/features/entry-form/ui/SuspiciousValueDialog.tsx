'use client';

import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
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
    <ConfirmDialog
      open={value !== null}
      onOpenChange={(open) => !open && onCancel()}
      title={t('suspiciousPointsConfirmTitle')}
      description={
        value && t('suspiciousPointsConfirmDescription', { value: formatNumber(value.totalValue) })
      }
      cancelLabel={tCommon('no')}
      confirmLabel={tCommon('yes')}
      onConfirm={onConfirm}
    />
  );
}
