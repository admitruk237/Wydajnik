'use client';

import { useTranslations } from 'next-intl';
import {
  PRODUCTIVITY_HIGH_MIN,
  PRODUCTIVITY_LOW_MAX,
  productivityLevelClass,
} from '@/entities/entry';

export function ProductivityLegend() {
  const t = useTranslations('dashboard');
  const levels = [
    { level: 'low', label: t('productivityLegendLow', { value: PRODUCTIVITY_LOW_MAX }) },
    {
      level: 'normal',
      label: t('productivityLegendNormal', {
        min: PRODUCTIVITY_LOW_MAX,
        max: PRODUCTIVITY_HIGH_MIN,
      }),
    },
    { level: 'high', label: t('productivityLegendHigh', { value: PRODUCTIVITY_HIGH_MIN }) },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
      <span className="font-medium">{t('productivityLegendTitle')}</span>
      {levels.map(({ level, label }) => (
        <span key={level} className={productivityLevelClass(level)}>
          <span className="relative top-[2px] mr-1.5 inline-block h-2 w-2 rounded-full bg-current" />
          <span className="align-middle">{label}</span>
        </span>
      ))}
    </div>
  );
}
