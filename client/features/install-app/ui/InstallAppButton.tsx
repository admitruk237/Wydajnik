'use client';

import { useTranslations } from 'next-intl';
import { Download } from 'lucide-react';
import { Button, type ButtonProps } from '@/shared/ui/button';
import { useInstallApp } from '../model/useInstallApp';
import { IosInstallDialog } from './IosInstallDialog';

interface Props {
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  onClick?: () => void;
}

export function InstallAppButton({ variant = 'outline', size, onClick }: Props) {
  const t = useTranslations('installApp');
  const { mode, isNonSafariIos, isIosDialogOpen, handleInstallClick, handleIosDialogOpenChange } =
    useInstallApp();

  if (mode === 'hidden') return null;

  function handleButtonClick(): void {
    onClick?.();
    handleInstallClick();
  }

  return (
    <>
      <Button variant={variant} size={size} onClick={handleButtonClick}>
        <Download aria-hidden="true" />
        {t('button')}
      </Button>

      {mode === 'ios' && (
        <IosInstallDialog
          open={isIosDialogOpen}
          isNonSafariIos={isNonSafariIos}
          onOpenChange={handleIosDialogOpenChange}
        />
      )}
    </>
  );
}
