import { useState } from 'react';
import {
  currentMonthString,
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
  shiftMonth,
  useMonthQuery,
  type MonthResponse,
} from '@/entities/entry';
import { useSettingsQuery, type UserSettings } from '@/entities/settings';
import { useAuthGuard } from '@/features/auth-login';
import { monthOf } from '@/shared/lib/calendar';
import { toDateStr } from '@/shared/lib/format';
import { useFirstSteps, type UseFirstStepsResult } from '@/widgets/first-steps';
import { useDashboardDialogs, type UseDashboardDialogsResult } from './useDashboardDialogs';

interface UseDashboardResult {
  isReady: boolean;
  month: string;
  loading: boolean;
  data: MonthResponse | null;
  settings: UserSettings | null;
  isCurrentMonth: boolean;
  showBufferWidgets: boolean;
  remainingDays: number;
  firstSteps: UseFirstStepsResult;
  dialogs: UseDashboardDialogsResult;
  handlePrevMonth: () => void;
  handleNextMonth: () => void;
  handleEntrySaved: (savedDate: string) => void;
}

export function useDashboard(): UseDashboardResult {
  const { isReady } = useAuthGuard('onboarded');
  const [month, setMonth] = useState(() => currentMonthString(new Date()));
  const entriesQuery = useMonthQuery(month, { enabled: isReady });
  const settingsQuery = useSettingsQuery({ enabled: isReady });
  const data = entriesQuery.data ?? null;
  const dialogs = useDashboardDialogs(entriesQuery.data?.days);

  const today = toDateStr(new Date());
  const isCurrentMonth = month === monthOf(today);
  const firstSteps = useFirstSteps({
    month,
    days: data?.days ?? null,
    enabled: isReady && isCurrentMonth,
  });

  function handleEntrySaved(savedDate: string) {
    setMonth(monthOf(savedDate));
    dialogs.closeEntry();
  }

  return {
    isReady,
    month,
    loading: !isReady || entriesQuery.isPending || settingsQuery.isPending,
    data,
    settings: settingsQuery.data ?? null,
    isCurrentMonth,
    showBufferWidgets: isCurrentMonth && isInLastThreeDaysOfMonth(today),
    remainingDays: remainingWorkingDays(today),
    firstSteps,
    dialogs,
    handlePrevMonth: () => setMonth((current) => shiftMonth(current, -1)),
    handleNextMonth: () => setMonth((current) => shiftMonth(current, 1)),
    handleEntrySaved,
  };
}
