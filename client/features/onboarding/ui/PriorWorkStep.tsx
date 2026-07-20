'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { SummaryEntryForm } from '@/features/summary-entry';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  hasPriorWork: boolean | null;
  onHasPriorWorkChange: (value: boolean) => void;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

export function PriorWorkStep({
  hasPriorWork,
  onHasPriorWorkChange,
  productivityMeasure,
  onSaved,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('priorWorkTitle')}</CardTitle>
        <CardDescription>{t('priorWorkDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex gap-3">
          <Button
            type="button"
            variant={hasPriorWork === false ? 'default' : 'outline'}
            onClick={() => onHasPriorWorkChange(false)}
          >
            {t('priorWorkNo')}
          </Button>
          <Button
            type="button"
            variant={hasPriorWork === true ? 'default' : 'outline'}
            onClick={() => onHasPriorWorkChange(true)}
          >
            {t('priorWorkYes')}
          </Button>
        </div>
        {hasPriorWork && (
          <SummaryEntryForm productivityMeasure={productivityMeasure} onSaved={onSaved} />
        )}
      </CardContent>
    </>
  );
}
