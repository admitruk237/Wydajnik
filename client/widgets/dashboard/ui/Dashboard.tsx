'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/shared/ui/skeleton';
import { useDashboard } from '../model/useDashboard';
import { DashboardHeader } from './DashboardHeader';
import { DashboardWidgets } from './DashboardWidgets';
import { MonthTableSection } from './MonthTableSection';
import { MonthNavigator } from './MonthNavigator';
import { EntryDialog } from './EntryDialog';
import { SummaryDialog } from './SummaryDialog';

const EarningsChart = dynamic(
  () => import('@/widgets/earnings-chart').then((m) => m.EarningsChart),
  { ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> },
);

export function Dashboard() {
  const {
    isReady,
    month,
    loading,
    data,
    settings,
    isCurrentMonth,
    showBufferWidgets,
    remainingDays,
    entryDialogDate,
    summaryDialogOpen,
    handleAddEntry,
    handleOpenSummary,
    handleEditDay,
    handlePrevMonth,
    handleNextMonth,
    handleEntryDialogOpenChange,
    handleSummaryDialogOpenChange,
  } = useDashboard();

  if (!isReady) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6 sm:py-4">
      <DashboardHeader onAddEntry={handleAddEntry} onOpenSummary={handleOpenSummary} />

      <DashboardWidgets
        loading={loading}
        data={data}
        settings={settings}
        showBufferWidgets={showBufferWidgets}
        remainingDays={remainingDays}
      />

      <MonthTableSection loading={loading} data={data} settings={settings} onEdit={handleEditDay} />

      <MonthNavigator
        month={month}
        isCurrentMonth={isCurrentMonth}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
      />

      {loading ? (
        <Skeleton className="h-[300px] w-full" />
      ) : (
        data && data.days.length > 0 && <EarningsChart days={data.days} />
      )}

      <EntryDialog
        date={entryDialogDate}
        productivityMeasure={settings?.productivityMeasure ?? null}
        onOpenChange={handleEntryDialogOpenChange}
        onSaved={() => handleEntryDialogOpenChange(false)}
      />

      <SummaryDialog
        open={summaryDialogOpen}
        productivityMeasure={settings?.productivityMeasure ?? null}
        onOpenChange={handleSummaryDialogOpenChange}
        onSaved={() => handleSummaryDialogOpenChange(false)}
      />
    </div>
  );
}
