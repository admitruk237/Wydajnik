'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import type { CurrentUser } from '@/entities/user';

interface Props {
  user: CurrentUser;
}

export function AccountSection({ user }: Props) {
  const t = useTranslations('profile');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('accountSection')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('email')}</span>
          <span>{user.email}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('displayName')}</span>
          <span>{user.displayName}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('provider')}</span>
          <span>{user.provider}</span>
        </div>
      </CardContent>
    </Card>
  );
}
