import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/shared/lib/cn';

export const cardVariants = cva('rounded-lg border', {
  variants: {
    surface: {
      page: 'bg-card text-card-foreground',
      modal: 'bg-card text-card-foreground shadow-xl',
    },
  },
  defaultVariants: {
    surface: 'page',
  },
});

interface CardProps extends ComponentProps<'div'>, VariantProps<typeof cardVariants> {}

export function Card({ className, surface, ...props }: CardProps) {
  return <div className={cn(cardVariants({ surface, className }))} {...props} />;
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex flex-col space-y-1 p-4 sm:space-y-1.5 sm:p-6', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('text-lg font-semibold leading-none tracking-tight sm:text-2xl', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('text-sm text-muted-foreground', className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-4 pt-0 sm:p-6 sm:pt-0', className)} {...props} />;
}
