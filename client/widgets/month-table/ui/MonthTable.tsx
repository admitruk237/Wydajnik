'use client';

import { memo } from 'react';
import { useTranslations } from 'next-intl';
import type { DailyEntryRow, MonthlySummary } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { useMonthTable } from '../model/useMonthTable';
import { ProductivityLegend } from './productivity-legend';
import { DeleteEntryDialog } from './DeleteEntryDialog';
import { MonthEntriesTable } from './MonthEntriesTable';

interface Props {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  settings: UserSettings;
  onEdit: (date: string) => void;
}

export const MonthTable = memo(function MonthTable({ days, monthly, settings, onEdit }: Props) {
  const t = useTranslations('dashboard');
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
    <div className="space-y-3">
      <ProductivityLegend />
      <MonthEntriesTable
        days={days}
        monthly={monthly}
        settings={settings}
        onEdit={onEdit}
        onDelete={handleDeleteRequest}
      />
      <DeleteEntryDialog
        open={pendingDeleteId !== null}
        onOpenChange={handleDeleteDialogChange}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
});
