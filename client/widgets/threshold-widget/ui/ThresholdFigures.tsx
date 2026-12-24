import { useTranslations } from 'next-intl';
import type { ProductivityMeasure } from '@/entities/settings';
import { formatAmount, formatNumber } from '@/shared/lib/format';

interface Props {
  productivity: number | null;
  measure: ProductivityMeasure;
  moneyLabel: string;
  money: number;
  currency: string;
}

export function ThresholdFigures({ productivity, measure, moneyLabel, money, currency }: Props) {
  const t = useTranslations('dashboard');

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{t('exactProductivity')}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-4xl font-semibold leading-none sm:text-5xl">
            {formatNumber(productivity)}
          </span>
          <span className="text-sm text-muted-foreground">
            {t('productivityUnit', { measure })}
          </span>
        </p>
      </div>
      <div className="min-w-0 sm:text-right">
        <p className="text-sm text-muted-foreground">{moneyLabel}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2 sm:justify-end">
          <span className="font-display text-3xl font-semibold leading-none sm:text-4xl">
            {formatAmount(money)}
          </span>
          <span className="text-sm text-muted-foreground">{currency}</span>
        </p>
      </div>
    </div>
  );
}
