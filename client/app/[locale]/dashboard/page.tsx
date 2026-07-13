'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { MonthTable } from '@/components/month-table';
import { ThresholdWidget } from '@/components/threshold-widget';
import { BufferWidget } from '@/components/buffer-widget';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';
import { getMonth } from '@/lib/api/entries';
import { currentMonthString, isInLastThreeDaysOfMonth, remainingWorkingDays, shiftMonth } from '@/lib/month';
import type { MonthlySummary, MonthResponse } from '@/lib/types';

const EarningsChart = dynamic(
  () => import('@/components/earnings-chart').then((m) => m.EarningsChart),
  { ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> },
);

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [month, setMonth] = useState(() => currentMonthString(new Date()));
  const [data, setData] = useState<MonthResponse | null>(null);
  const [loading, setLoading] = useState(true);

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

  const load = useCallback(async (targetMonth: string) => {
    setLoading(true);
    try {
      const result = await getMonth(targetMonth);
      setData(result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.onboardingCompleted) {
      load(month);
    }
  }, [authLoading, user, month, load]);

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
    <div className="flex flex-col gap-6 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[6rem] text-center font-medium">{month}</span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ThresholdWidget widgets={data?.widgets ?? EMPTY_WIDGETS} />
        {showBufferWidgets && (
          <BufferWidget
            widgets={data?.widgets ?? EMPTY_WIDGETS}
            monthly={data?.monthly ?? EMPTY_MONTHLY}
            remainingWorkingDays={remainingDays}
          />
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading || !data ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <MonthTable days={data.days} monthly={data.monthly} />
          )}
        </CardContent>
      </Card>

      {!loading && data && data.days.length > 0 && (
        <EarningsChart days={data.days} />
      )}
    </div>
  );
}

const EMPTY_WIDGETS = {
  currentThreshold: null,
  nextThreshold: null,
  productivity: null,
  paymentType: 'per_hour' as const,
  avgDailyHours: null,
  pointsBuffer: null,
  pointsBufferPerHour: null,
  pointsToNext: null,
};

const EMPTY_MONTHLY: MonthlySummary = {
  totalValue: 0,
  totalHours: 0,
  totalNightHours: 0,
  productivity: null,
  threshold: null,
  basePay: 0,
  nightBonus: 0,
  housingBonus: 0,
  total: 0,
};
