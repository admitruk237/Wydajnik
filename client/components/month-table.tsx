'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { TotalsRow } from '@/components/totals-row';
import { formatCurrency, formatHours, formatNumber } from '@/lib/format';
import type { DailyEntryRow, MonthlySummary } from '@/lib/types';
import { Link } from '@/i18n/navigation';

interface MonthTableProps {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
}

export function MonthTable({ days, monthly }: MonthTableProps) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  if (days.length === 0) {
    return <p className="py-8 text-center text-muted-foreground">{t('noEntries')}</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('tableDate')}</TableHead>
          <TableHead>{t('tablePoints')}</TableHead>
          <TableHead>{t('tableThreshold')}</TableHead>
          <TableHead>{t('tableNightHours')}</TableHead>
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
            <TableCell>{day.date}</TableCell>
            <TableCell>{formatNumber(day.totalValue)}</TableCell>
            <TableCell>
              {day.result.threshold
                ? `${tCommon('level')} ${day.result.threshold.level}`
                : t('noThreshold')}
            </TableCell>
            <TableCell>{formatHours(day.nightHours)}</TableCell>
            <TableCell>{formatCurrency(day.result.total)}</TableCell>
            <TableCell className="text-right">
              <Button asChild variant="ghost" size="sm">
                <Link href={{ pathname: '/log', query: { date: day.date } }}>
                  {t('editEntry')}
                </Link>
              </Button>
            </TableCell>
          </motion.tr>
        ))}
        <TotalsRow monthly={monthly} />
      </TableBody>
    </Table>
  );
}
