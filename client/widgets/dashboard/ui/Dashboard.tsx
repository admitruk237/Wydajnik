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
import { ScheduleEditor } from '@/features/schedule-editor';
import { FirstSteps } from '@/widgets/first-steps';
import { MIN_CHART_DAYS } from '../model/constants';
import { ScheduleTable } from '@/widgets/schedule-table';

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
    firstSteps,
    entryDialogDate,
    summaryDialogOpen,
    scheduleDialogOpen,
    handleAddEntry,
    handleOpenSummary,
    handleOpenSchedule,
    handleEditDay,
    handlePrevMonth,
    handleNextMonth,
    handleEntryDialogOpenChange,
    handleEntrySaved,
    handleSummaryDialogOpenChange,
    handleScheduleDialogOpenChange,
  } = useDashboard();

  if (!isReady) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6 sm:py-4">
      <DashboardHeader
        hasActions={!firstSteps.isVisible}
        onAddEntry={handleAddEntry}
        onOpenSummary={handleOpenSummary}
      />

      <MonthNavigator
        month={month}
        isCurrentMonth={isCurrentMonth}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
      />

      {firstSteps.isVisible ? (
        <FirstSteps
          checklist={firstSteps.checklist}
          onAddEntry={handleAddEntry}
          onOpenSummary={handleOpenSummary}
          onOpenSchedule={handleOpenSchedule}
          onDismiss={firstSteps.handleDismiss}
        />
      ) : (
        <DashboardWidgets
          month={month}
          loading={loading}
          data={data}
          settings={settings}
          showBufferWidgets={showBufferWidgets}
          remainingDays={remainingDays}
        />
      )}

      <ScheduleTable
        month={month}
        data={data}
        onSetupSchedule={handleOpenSchedule}
      />

      <MonthTableSection loading={loading} data={data} settings={settings} onEdit={handleEditDay} />

      {loading ? (
        <Skeleton className="h-[300px] w-full" />
      ) : (
        data && data.days.length >= MIN_CHART_DAYS && <EarningsChart days={data.days} />
      )}

      <EntryDialog
        date={entryDialogDate}
        productivityMeasure={settings?.productivityMeasure ?? null}
        onOpenChange={handleEntryDialogOpenChange}
        onSaved={handleEntrySaved}
      />

      <ScheduleEditor
        month={month}
        isShiftTimeRequired={settings?.employmentType === 'umowa_o_prace'}
        open={scheduleDialogOpen}
        onOpenChange={handleScheduleDialogOpenChange}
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
