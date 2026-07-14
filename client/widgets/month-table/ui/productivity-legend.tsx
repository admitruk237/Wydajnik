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
      <span className={cn(productivityLevelClass('low'))}>
        <span className="relative top-[2px] mr-1.5 inline-block h-2 w-2 rounded-full bg-current" />
        <span className="align-middle">
          {t('productivityLegendLow', { value: PRODUCTIVITY_LOW_MAX })}
        </span>
      </span>
      <span className={cn(productivityLevelClass('normal'))}>
        <span className="relative top-[2px] mr-1.5 inline-block h-2 w-2 rounded-full bg-current" />
        <span className="align-middle">
          {t('productivityLegendNormal', {
            min: PRODUCTIVITY_LOW_MAX,
            max: PRODUCTIVITY_HIGH_MIN,
          })}
        </span>
      </span>
      <span className={cn(productivityLevelClass('high'))}>
        <span className="relative top-[2px] mr-1.5 inline-block h-2 w-2 rounded-full bg-current" />
        <span className="align-middle">
          {t('productivityLegendHigh', { value: PRODUCTIVITY_HIGH_MIN })}
        </span>
      </span>
    </div>
  );
}
