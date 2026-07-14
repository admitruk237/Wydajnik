'use client';

import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';
import { Button } from '@/shared/ui/button';
import { formatAmount, formatHours, formatNumber, formatShortDate } from '@/shared/lib/format';
import type { DailyEntryRow, MonthlySummary } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { TotalsRow } from './totals-row';

interface Props {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  settings: UserSettings;
  onEdit: (date: string) => void;
}

export function MonthTable({ days, monthly, settings, onEdit }: Props) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const locale = useLocale();

  if (days.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-muted-foreground sm:py-8 sm:text-base">
        {t('noEntries')}
      </p>
    );
  }

  return (
    <Table className="whitespace-nowrap">
      <TableHeader>
        <TableRow>
          <TableHead>{t('tableDate')}</TableHead>
          <TableHead>{t('tablePoints')}</TableHead>
          <TableHead>{t('tableProductivity')}</TableHead>
          <TableHead>{t('tableThreshold')}</TableHead>
          <TableHead>{t('tableHours')}</TableHead>
          {settings.nightBonusEnabled && (
            <TableHead>{t('tableNightHours')}</TableHead>
          )}
          {settings.housingBonusEnabled && (
            <TableHead>{t('tableHousing')}</TableHead>
          )}
          <TableHead>{t('tableEarnings')}</TableHead>
          <TableHead className="sr-only">{t('editEntry')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {days.map((day, index) => (
          <motion.tr
            key={day.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15, delay: Math.min(index * 0.02, 0.3) }}
            className="border-b transition-colors hover:bg-muted/50"
          >
            <TableCell>{formatShortDate(day.date, locale)}</TableCell>
            <TableCell>{formatNumber(day.totalValue)}</TableCell>
            <TableCell>{formatNumber(day.result.productivity)}</TableCell>
            <TableCell>
              {day.result.threshold
                ? `${tCommon('level')} ${day.result.threshold.level}`
                : t('noThreshold')}
            </TableCell>
            <TableCell>{formatHours(day.hoursWorked)}</TableCell>
            {settings.nightBonusEnabled && (
              <TableCell>
                {formatHours(day.nightHours)} ({formatAmount(day.result.nightBonus)})
              </TableCell>
            )}
            {settings.housingBonusEnabled && (
              <TableCell>{formatAmount(day.result.housingBonus)}</TableCell>
            )}
            <TableCell>{formatAmount(day.result.total)}</TableCell>
            <TableCell className="text-right">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm"
                onClick={() => onEdit(day.date)}
              >
                {t('editEntry')}
              </Button>
            </TableCell>
          </motion.tr>
        ))}
        <TotalsRow monthly={monthly} settings={settings} />
      </TableBody>
    </Table>
  );
}
