'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/shared/ui/skeleton';
import { FirstSteps } from '@/widgets/first-steps';
import { ScheduleTable } from '@/widgets/schedule-table';
import { MIN_CHART_DAYS } from '../model/constants';
import { useDashboard } from '../model/useDashboard';
import { DashboardDialogs } from './DashboardDialogs';
import { DashboardHeader } from './DashboardHeader';
import { DashboardWidgets } from './DashboardWidgets';
import { MonthNavigator } from './MonthNavigator';
import { MonthTableSection } from './MonthTableSection';

function ChartSkeleton() {
  return <Skeleton className="h-[300px] w-full" />;
}

const EarningsChart = dynamic(
  () => import('@/widgets/earnings-chart').then((module) => module.EarningsChart),
  { ssr: false, loading: ChartSkeleton }
);

export function Dashboard() {
  const { isReady, month, loading, data, settings, firstSteps, dialogs, ...dashboard } =
    useDashboard();

  if (!isReady) return null;

  const openSummary = () => dialogs.setSummaryOpen(true);

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6 sm:py-4">
      <DashboardHeader
        hasActions={!firstSteps.isVisible}
        onAddEntry={dialogs.openEntry}
        onOpenSummary={openSummary}
      />
      <MonthNavigator
        month={month}
        isCurrentMonth={dashboard.isCurrentMonth}
        onPrevMonth={dashboard.handlePrevMonth}
        onNextMonth={dashboard.handleNextMonth}
      />

      {firstSteps.isVisible ? (
        <FirstSteps
          checklist={firstSteps.checklist}
          onAddEntry={dialogs.openEntry}
          onOpenSummary={openSummary}
          onOpenSchedule={dialogs.openSchedule}
          onDismiss={firstSteps.handleDismiss}
        />
      ) : (
        <DashboardWidgets
          month={month}
          loading={loading}
          data={data}
          settings={settings}
          showBufferWidgets={dashboard.showBufferWidgets}
          remainingDays={dashboard.remainingDays}
        />
      )}

      <ScheduleTable month={month} data={data} onSetupSchedule={dialogs.openSchedule} />
      <MonthTableSection
        loading={loading}
        data={data}
        settings={settings}
        onEdit={dialogs.editDay}
      />

      {loading && <ChartSkeleton />}
      {!loading && data && data.days.length >= MIN_CHART_DAYS && <EarningsChart days={data.days} />}

      <DashboardDialogs
        month={month}
        settings={settings}
        dialogs={dialogs}
        onEntrySaved={dashboard.handleEntrySaved}
      />
    </div>
  );
}
