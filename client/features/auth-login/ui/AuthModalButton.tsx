'use client';

import { useState, type ReactNode } from 'react';
import { Button, type ButtonProps } from '@/shared/ui/button';
import type { SignInTab } from '../model/useAuthTabs';
import { AuthDialog } from './AuthDialog';

interface Props {
  defaultTab: SignInTab;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
  children: ReactNode;
}

export function AuthModalButton({ defaultTab, variant, size, className, children }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        {children}
      </Button>

      <AuthDialog open={open} defaultTab={defaultTab} onOpenChange={setOpen} />
    </>
  );
}
