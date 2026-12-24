'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { useDeleteMeMutation } from '@/entities/user';
import { useRouter } from '@/shared/i18n/navigation';

export function DeleteAccountDialog() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const deleteMeMutation = useDeleteMeMutation();
  const router = useRouter();

  const [open, setOpen] = useState(false);

  async function handleDelete() {
    try {
      await deleteMeMutation.mutateAsync();
      router.replace('/');
    } finally {
      setOpen(false);
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      trigger={<Button variant="destructive">{t('deleteAccountButton')}</Button>}
      title={t('deleteConfirmTitle')}
      description={t('deleteConfirmDescription')}
      cancelLabel={tCommon('cancel')}
      confirmLabel={t('deleteConfirmButton')}
      confirmVariant="destructive"
      isConfirming={deleteMeMutation.isPending}
      onConfirm={handleDelete}
    />
  );
}
