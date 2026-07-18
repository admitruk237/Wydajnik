'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { Card, CardContent } from '@/shared/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { MonthTable } from '@/widgets/month-table';
import { ThresholdWidget } from '@/widgets/threshold-widget';
import { BufferWidget } from '@/widgets/buffer-widget';
import { EntryForm, defaultDate } from '@/features/entry-form';
import { SummaryEntryForm } from '@/features/summary-entry';
import { useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import {
  useMonthQuery,
  currentMonthString,
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
  shiftMonth,
} from '@/entities/entry';
import { useSettingsQuery } from '@/entities/settings';

const EarningsChart = dynamic(
  () => import('@/widgets/earnings-chart').then((m) => m.EarningsChart),
  { ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> },
);

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tLog = useTranslations('log');
  const { data: user, isPending: authLoading } = useMeQuery();
  const router = useRouter();

  const [month, setMonth] = useState(() => currentMonthString(new Date()));
  const [entryDialogDate, setEntryDialogDate] = useState<string | null>(null);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (!user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [authLoading, user, router]);

  const canLoadData = !authLoading && !!user?.onboardingCompleted;
  const entriesQuery = useMonthQuery(month, { enabled: canLoadData });
  const settingsQuery = useSettingsQuery({ enabled: canLoadData });
  const loading = !canLoadData || entriesQuery.isPending || settingsQuery.isPending;
  const data = entriesQuery.data ?? null;
  const settings = settingsQuery.data ?? null;

  if (authLoading || !user || !user.onboardingCompleted) {
    return null;
  }

  // Show the projection widget when the current real-world date falls in
  // the last 3 days of the *displayed* month.
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const isCurrentMonth = month === currentMonthString(today);
  const showBufferWidgets = isCurrentMonth && isInLastThreeDaysOfMonth(todayStr);
  const remainingDays = remainingWorkingDays(todayStr);

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6 sm:py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            className="animate-attention-pulse sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
            onClick={() => setEntryDialogDate(defaultDate())}
          >
            <Plus className="h-4 w-4" />
            {t('addEntry')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
            onClick={() => setSummaryDialogOpen(true)}
          >
            {t('summaryButton')}
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{t('buttonsHint')}</p>

      {loading || !data || !settings ? (
        <div className="flex flex-col gap-3 sm:gap-4">
          <Skeleton className="h-48 w-full" />
          {showBufferWidgets && <Skeleton className="h-48 w-full" />}
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:gap-4">
          <ThresholdWidget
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
      )}

      <Card>
        <CardContent className="pt-4 sm:pt-6">
          {loading || !data || !settings ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <MonthTable
              days={data.days}
              monthly={data.monthly}
              settings={settings}
              onEdit={(date) => {
                const day = data.days.find((d) => d.date === date);
                if (day?.startTime === null) {
                  setSummaryDialogOpen(true);
                } else {
                  setEntryDialogDate(date);
                }
              }}
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 sm:h-10 sm:w-10"
          aria-label="Previous month"
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-[6rem] text-center text-sm font-medium sm:text-base">{month}</span>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 sm:h-10 sm:w-10"
          aria-label="Next month"
          disabled={isCurrentMonth}
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-[300px] w-full" />
      ) : (
        data && data.days.length > 0 && <EarningsChart days={data.days} />
      )}

      <Dialog
        open={entryDialogDate !== null}
        onOpenChange={(open) => !open && setEntryDialogDate(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tLog('title')}</DialogTitle>
          </DialogHeader>
          {entryDialogDate && settings && (
            <EntryForm
              initialDate={entryDialogDate}
              productivityMeasure={settings.productivityMeasure}
              onSaved={() => setEntryDialogDate(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={summaryDialogOpen} onOpenChange={setSummaryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('summaryButton')}</DialogTitle>
          </DialogHeader>
          {settings && (
            <SummaryEntryForm
              productivityMeasure={settings.productivityMeasure}
              onSaved={() => setSummaryDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
