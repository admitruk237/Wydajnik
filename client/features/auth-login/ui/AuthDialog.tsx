'use client';

import { useTranslations } from 'next-intl';
import { FormDialog } from '@/shared/ui/form-dialog';
import type { SignInTab } from '../model/useAuthTabs';
import { LoginRegisterCard } from './LoginRegisterCard';

interface Props {
  open: boolean;
  defaultTab: SignInTab;
  onOpenChange: (open: boolean) => void;
}

export function AuthDialog({ open, defaultTab, onOpenChange }: Props) {
  const t = useTranslations('landing');

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="medium"
      isHeaderVisible={false}
      title={t('title')}
      description={t('subtitle')}
    >
      <LoginRegisterCard defaultTab={defaultTab} />
    </FormDialog>
  );
}
