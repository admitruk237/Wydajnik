'use client';

import type { ReactNode } from 'react';
import { useFormState } from 'react-hook-form';
import { Button } from '@/shared/ui/button';

interface Props {
  children: ReactNode;
}

export function FormSubmitButton({ children }: Props) {
  const { isSubmitting } = useFormState();

  return (
    <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
      {children}
    </Button>
  );
}
