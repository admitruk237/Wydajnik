'use client';

import { useTranslations } from 'next-intl';
import { TableCell, TableRow } from '@/components/ui/table';
import { CountUp } from '@/components/count-up';
import { formatCurrency, formatHours, formatNumber } from '@/lib/format';
import type { MonthlySummary } from '@/lib/types';

interface TotalsRowProps {
  monthly: MonthlySummary;
}

export function TotalsRow({ monthly }: TotalsRowProps) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  return (
    <TableRow className="border-t-2 font-semibold">
      <TableCell>{t('total')}</TableCell>
      <TableCell>{formatNumber(monthly.totalValue)}</TableCell>
      <TableCell>
        {monthly.threshold
          ? `${tCommon('level')} ${monthly.threshold.level}`
          : t('noThreshold')}
      </TableCell>
      <TableCell>{formatHours(monthly.totalNightHours)}</TableCell>
      <TableCell>
        <CountUp value={monthly.total} formatter={formatCurrency} />
      </TableCell>
      <TableCell aria-hidden />
    </TableRow>
  );
}
