'use client';

import { useTranslations } from 'next-intl';
import {
  PRODUCTIVITY_LOW_MAX,
  PRODUCTIVITY_HIGH_MIN,
  productivityLevelClass,
} from '@/entities/entry';
import { cn } from '@/shared/lib/cn';

export function ProductivityLegend() {
  const t = useTranslations('dashboard');

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
      <span className="font-medium">{t('productivityLegendTitle')}</span>
      <span className={cn('inline-flex items-center gap-1', productivityLevelClass('low'))}>
        <span className="h-2 w-2 rounded-full bg-current" />
        {t('productivityLegendLow', { value: PRODUCTIVITY_LOW_MAX })}
      </span>
      <span className={cn('inline-flex items-center gap-1', productivityLevelClass('normal'))}>
        <span className="h-2 w-2 rounded-full bg-current" />
        {t('productivityLegendNormal', {
          min: PRODUCTIVITY_LOW_MAX,
          max: PRODUCTIVITY_HIGH_MIN,
        })}
      </span>
      <span className={cn('inline-flex items-center gap-1', productivityLevelClass('high'))}>
        <span className="h-2 w-2 rounded-full bg-current" />
        {t('productivityLegendHigh', { value: PRODUCTIVITY_HIGH_MIN })}
      </span>
    </div>
  );
}
