'use client';

import { useTranslations } from 'next-intl';
import { TableCell, TableRow } from '@/components/ui/table';
import { CountUp } from '@/components/count-up';
import { formatAmount, formatHours, formatNumber } from '@/lib/format';
import type { MonthlySummary, UserSettings } from '@/lib/types';

interface TotalsRowProps {
  monthly: MonthlySummary;
  settings: UserSettings;
}

export function TotalsRow({ monthly, settings }: TotalsRowProps) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  return (
    <TableRow className="border-t-2 font-semibold">
      <TableCell>{t('total')}</TableCell>
      <TableCell>{formatNumber(monthly.totalValue)}</TableCell>
      <TableCell>{formatNumber(monthly.productivity)}</TableCell>
      <TableCell>
        {monthly.threshold
          ? `${tCommon('level')} ${monthly.threshold.level}`
          : t('noThreshold')}
      </TableCell>
      <TableCell>{formatHours(monthly.totalHours)}</TableCell>
      {settings.nightBonusEnabled && (
        <TableCell>
          {formatHours(monthly.totalNightHours)} ({formatAmount(monthly.nightBonus)})
        </TableCell>
      )}
      {settings.housingBonusEnabled && (
        <TableCell>{formatAmount(monthly.housingBonus)}</TableCell>
      )}
      <TableCell>
        <CountUp value={monthly.total} formatter={formatAmount} />
      </TableCell>
      <TableCell aria-hidden />
    </TableRow>
  );
}
