'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button, type ButtonProps } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/shared/ui/dialog';
import { LoginRegisterCard } from './LoginRegisterCard';

interface Props {
  defaultTab: 'login' | 'register';
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
  onTriggerClick?: () => void;
  children: ReactNode;
}

export function AuthModalButton({
  defaultTab,
  variant,
  size,
  className,
  onTriggerClick,
  children,
}: Props) {
  const t = useTranslations('landing');
  const [open, setOpen] = useState(false);

  function handleTriggerClick() {
    onTriggerClick?.();
    setOpen(true);
  }

  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={handleTriggerClick}>
        {children}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="sr-only">
            <DialogTitle>{t('title')}</DialogTitle>
            <DialogDescription>{t('subtitle')}</DialogDescription>
          </DialogHeader>
          <LoginRegisterCard defaultTab={defaultTab} />
        </DialogContent>
      </Dialog>
    </>
  );
}
