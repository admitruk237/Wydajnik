'use client';

import { useId, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cva } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

const toggleWrapperVariants = cva('', {
  variants: {
    inset: {
      none: '',
      card: 'px-4 pb-4 sm:px-6 sm:pb-6',
    },
  },
  defaultVariants: { inset: 'none' },
});

interface Props {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  inset?: 'none' | 'card';
}

export function Disclosure({ label, open, onOpenChange, children, inset = 'none' }: Props) {
  const panelId = useId();

  return (
    <div>
      <div className={toggleWrapperVariants({ inset })}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => onOpenChange(!open)}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {label}
          <ChevronDown
            className={cn(
              'size-4 shrink-0 transition-transform motion-reduce:transition-none',
              open && 'rotate-180',
            )}
            aria-hidden
          />
        </button>
      </div>
      <div id={panelId} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
