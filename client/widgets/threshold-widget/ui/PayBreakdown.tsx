import { useTranslations } from 'next-intl';
import { cva } from 'class-variance-authority';
import { formatAmount } from '@/shared/lib/format';
import type { MonthlySummary } from '@/entities/entry';
import { buildPayBreakdown } from '../model/payBreakdown';

const rowVariants = cva('flex items-baseline justify-between gap-4 border-t py-2 text-sm', {
  variants: {
    isTotal: {
      true: 'font-medium',
      false: 'text-muted-foreground',
    },
  },
  defaultVariants: { isTotal: false },
});

interface Props {
  monthly: MonthlySummary;
  currency: string;
}

export function PayBreakdown({ monthly, currency }: Props) {
  const t = useTranslations('dashboard.payBreakdown');
  const rows = buildPayBreakdown(monthly);

  return (
    <section>
      <h3 className="mb-1 text-sm font-medium">{t('title')}</h3>
      <dl>
        {rows.map((row) => (
          <div key={row.key} className={rowVariants({ isTotal: row.isTotal })}>
            <dt>{t(row.key, { days: monthly.sickDays, hours: monthly.forceMajeureHours })}</dt>
            <dd className="shrink-0 whitespace-nowrap tabular-nums">
              {formatAmount(row.amount)} {currency}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">{t('note')}</p>
    </section>
  );
}
