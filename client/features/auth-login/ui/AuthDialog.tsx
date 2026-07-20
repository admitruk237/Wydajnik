'use client';

import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { LoginRegisterCard } from './LoginRegisterCard';

interface Props {
  open: boolean;
  defaultTab: 'login' | 'register';
  onOpenChange: (open: boolean) => void;
}

export function AuthDialog({ open, defaultTab, onOpenChange }: Props) {
  const t = useTranslations('landing');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="sr-only">
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('subtitle')}</DialogDescription>
        </DialogHeader>
        <LoginRegisterCard defaultTab={defaultTab} />
      </DialogContent>
    </Dialog>
  );
}
