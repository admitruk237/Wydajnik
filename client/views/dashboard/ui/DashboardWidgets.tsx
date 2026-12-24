import { memo } from 'react';
import { Skeleton } from '@/shared/ui/skeleton';
import { ThresholdWidget } from '@/widgets/threshold-widget';
import { BufferWidget } from '@/widgets/buffer-widget';
import type { MonthResponse } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';

interface Props {
  month: string;
  loading: boolean;
  data: MonthResponse | null;
  settings: UserSettings | null;
  showBufferWidgets: boolean;
  remainingDays: number;
}

export const DashboardWidgets = memo(function DashboardWidgets({
  month,
  loading,
  data,
  settings,
  showBufferWidgets,
  remainingDays,
}: Props) {
  if (loading || !data || !settings) {
    return (
      <div className="flex flex-col gap-3 sm:gap-4">
        <Skeleton className="h-48 w-full" />
        {showBufferWidgets && <Skeleton className="h-48 w-full" />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <ThresholdWidget
        month={month}
        widgets={data.widgets}
        settings={settings}
        monthly={data.monthly}
        remainingWorkingDays={remainingDays}
      />
      {showBufferWidgets && (
        <BufferWidget
          widgets={data.widgets}
          monthly={data.monthly}
          remainingWorkingDays={remainingDays}
        />
      )}
    </div>
  );
});
