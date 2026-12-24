'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { DeleteAccountDialog } from '@/features/delete-account';

export function DangerZoneSection() {
  const t = useTranslations('profile');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dangerZone')}</CardTitle>
        <CardDescription>{t('deleteConfirmDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <DeleteAccountDialog />
      </CardContent>
    </Card>
  );
}
