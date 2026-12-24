import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

interface Props {
  title: string;
  children: ReactNode;
}

export function LegalDocument({ title, children }: Props) {
  const t = useTranslations('legal');

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {children}
      <p className="text-sm text-muted-foreground">{t('lastUpdated')}</p>
    </article>
  );
}
