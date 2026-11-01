'use client';

import { useTranslations } from 'next-intl';
import { Share, SquarePlus, Check, type LucideIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';

interface Step {
  icon: LucideIcon;
  messageKey: 'iosStepShare' | 'iosStepAddToHome' | 'iosStepConfirm';
}

const STEPS: Step[] = [
  { icon: Share, messageKey: 'iosStepShare' },
  { icon: SquarePlus, messageKey: 'iosStepAddToHome' },
  { icon: Check, messageKey: 'iosStepConfirm' },
];

interface Props {
  open: boolean;
  isNonSafariIos: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IosInstallDialog({ open, isNonSafariIos, onOpenChange }: Props) {
  const t = useTranslations('installApp');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('iosTitle')}</DialogTitle>
          <DialogDescription>{t('iosDescription')}</DialogDescription>
        </DialogHeader>

        <ol className="flex flex-col gap-3">
          {STEPS.map(({ icon: Icon, messageKey }) => (
            <li key={messageKey} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-secondary text-foreground">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm">{t(messageKey)}</span>
            </li>
          ))}
        </ol>

        {isNonSafariIos && (
          <p className="rounded-md bg-secondary p-3 text-sm text-muted-foreground">
            {t('iosOtherBrowser')}
          </p>
        )}

        <Button onClick={() => onOpenChange(false)}>{t('iosClose')}</Button>
      </DialogContent>
    </Dialog>
  );
}
