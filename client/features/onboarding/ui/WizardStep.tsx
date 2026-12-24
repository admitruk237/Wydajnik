import type { ReactNode } from 'react';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';

interface Props {
  title: string;
  description: string;
  children: ReactNode;
}

export function WizardStep({ title, description, children }: Props) {
  return (
    <>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </>
  );
}
