'use client';

import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { AlertTriangle, Trash2 } from 'lucide-react';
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
import { cn } from '@/shared/lib/cn';
import {
  getProductivityLevel,
  productivityLevelClass,
  SUSPICIOUS_DAILY_POINTS,
  type DailyEntryRow,
  type MonthlySummary,
} from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { useMonthTable } from '../model/useMonthTable';
import { TotalsRow } from './totals-row';
import { ProductivityLegend } from './productivity-legend';
import { DeleteEntryDialog } from './DeleteEntryDialog';

interface Props {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  settings: UserSettings;
  onEdit: (date: string) => void;
}

export function MonthTable({ days, monthly, settings, onEdit }: Props) {
  const t = useTranslations('dashboard');
  const tLog = useTranslations('log');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const isContractType = settings.employmentType === 'umowa_o_prace';
  const {
    pendingDeleteId,
    isDeleting,
    handleDeleteRequest,
    handleDeleteDialogChange,
    handleDeleteConfirm,
  } = useMonthTable();

  if (days.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-muted-foreground sm:py-8 sm:text-base">
        {t('noEntries')}
      </p>
    );
  }

  return (
    <div className="space-y-2 sm:space-y-3">
      <ProductivityLegend />
      <Table className="whitespace-nowrap">
        <TableHeader>
          <TableRow>
            <TableHead>{t('tableDate')}</TableHead>
            <TableHead>{t('tablePoints')}</TableHead>
            <TableHead>{t('tableProductivity')}</TableHead>
            <TableHead>{t('tableThreshold')}</TableHead>
            <TableHead>{t('tableHours')}</TableHead>
            {(isContractType || settings.nightBonusEnabled) && (
              <TableHead>{t('tableNightHours')}</TableHead>
            )}
            {!isContractType && settings.housingBonusEnabled && (
              <TableHead>{t('tableHousing')}</TableHead>
            )}
            {isContractType && (
              <>
                <TableHead>{t('tableOvertimeDay')}</TableHead>
                <TableHead>{t('tableOvertimeNight')}</TableHead>
              </>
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
              <TableCell>
                {day.startTime === null ? t('summaryLabel') : formatShortDate(day.date, locale)}
              </TableCell>
              <TableCell>
                <span className="inline-flex items-center gap-1">
                  {formatNumber(day.totalValue)}
                  {day.totalValue > SUSPICIOUS_DAILY_POINTS && (
                    <AlertTriangle className="h-3.5 w-3.5 text-destructive" role="img">
                      <title>{t('suspiciousPointsHint')}</title>
                    </AlertTriangle>
                  )}
                </span>
              </TableCell>
              <TableCell className={cn(productivityLevelClass(getProductivityLevel(day.result.productivity)))}>
                {formatNumber(day.result.productivity)}
              </TableCell>
              <TableCell>
                {day.result.threshold
                  ? `${tCommon('level')} ${day.result.threshold.level}`
                  : t('noThreshold')}
              </TableCell>
              <TableCell>{formatHours(day.hoursWorked)}</TableCell>
              {(isContractType || settings.nightBonusEnabled) && (
                <TableCell>
                  {formatHours(day.nightHours)} ({formatAmount(day.result.nightBonus)})
                </TableCell>
              )}
              {!isContractType && settings.housingBonusEnabled && (
                <TableCell>{formatAmount(day.result.housingBonus)}</TableCell>
              )}
              {isContractType && (
                <>
                  <TableCell>{formatHours(day.overtimeDayHours)}</TableCell>
                  <TableCell>{formatHours(day.overtimeNightHours)}</TableCell>
                </>
              )}
              <TableCell>{formatAmount(day.result.total)}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm"
                    onClick={() => onEdit(day.date)}
                  >
                    {t('editEntry')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive sm:h-9 sm:w-9"
                    aria-label={tLog('deleteButton')}
                    onClick={() => handleDeleteRequest(day.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </motion.tr>
          ))}
          <TotalsRow monthly={monthly} settings={settings} />
        </TableBody>
      </Table>
      <DeleteEntryDialog
        open={pendingDeleteId !== null}
        onOpenChange={handleDeleteDialogChange}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
}
