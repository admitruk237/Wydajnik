import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useAuthGuard } from '@/features/auth-login';
import { defaultDate } from '@/features/entry-form';
import {
  useMonthQuery,
  currentMonthString,
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
  shiftMonth,
  type MonthResponse,
} from '@/entities/entry';
import { useFirstSteps, type UseFirstStepsResult } from '@/widgets/first-steps';
import { useSettingsQuery, type UserSettings } from '@/entities/settings';
import { hasAddEntryAction, withoutAction } from './addEntryAction';
import { MONTH_STRING_LENGTH } from './constants';

function subscribeNever(): () => void {
  return () => {};
}

function readAddEntryRequested(): boolean {
  return hasAddEntryAction(window.location.search);
}

function todayDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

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
  entryDialogDate: string | null;
  summaryDialogOpen: boolean;
  scheduleDialogOpen: boolean;
  handleAddEntry: () => void;
  handleOpenSummary: () => void;
  handleOpenSchedule: () => void;
  handleEditDay: (date: string) => void;
  handlePrevMonth: () => void;
  handleNextMonth: () => void;
  handleEntryDialogOpenChange: (open: boolean) => void;
  handleEntrySaved: (savedDate: string) => void;
  handleSummaryDialogOpenChange: (open: boolean) => void;
  handleScheduleDialogOpenChange: (open: boolean) => void;
}

export function useDashboard(): UseDashboardResult {
  const { isReady } = useAuthGuard('onboarded');

  const [month, setMonth] = useState(() => currentMonthString(new Date()));
  const [entryDialogDate, setEntryDialogDate] = useState<string | null>(null);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState<boolean>(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState<boolean>(false);

  const addEntryRequested = useSyncExternalStore(
    subscribeNever,
    readAddEntryRequested,
    () => false,
  );
  const [addEntryHandled, setAddEntryHandled] = useState<boolean>(false);

  if (addEntryRequested && !addEntryHandled) {
    setAddEntryHandled(true);
    setEntryDialogDate(defaultDate());
  }

  useEffect(() => {
    if (!addEntryRequested) return;
    const { search, pathname, hash } = window.location;
    window.history.replaceState(null, '', `${pathname}${withoutAction(search)}${hash}`);
  }, [addEntryRequested]);

  const entriesQuery = useMonthQuery(month, { enabled: isReady });
  const settingsQuery = useSettingsQuery({ enabled: isReady });
  const loading = !isReady || entriesQuery.isPending || settingsQuery.isPending;
  const data = entriesQuery.data ?? null;
  const settings = settingsQuery.data ?? null;

  const isCurrentMonth = month === currentMonthString(new Date());
  const firstSteps = useFirstSteps({
    month,
    days: data?.days ?? null,
    enabled: isReady && isCurrentMonth,
  });

  const today = new Date();
  const todayStr = todayDateString(today);
  const showBufferWidgets = isCurrentMonth && isInLastThreeDaysOfMonth(todayStr);
  const remainingDays = remainingWorkingDays(todayStr);

  function handleAddEntry(): void {
    setEntryDialogDate(defaultDate());
  }

  function handleOpenSummary(): void {
    setSummaryDialogOpen(true);
  }

  const handleOpenSchedule = useCallback((): void => {
    setScheduleDialogOpen(true);
  }, []);

  const handleEditDay = useCallback(
    (date: string): void => {
      const day = data?.days.find((d) => d.date === date);
      if (day?.startTime === null) {
        setSummaryDialogOpen(true);
      } else {
        setEntryDialogDate(date);
      }
    },
    [data],
  );

  function handlePrevMonth(): void {
    setMonth((m) => shiftMonth(m, -1));
  }

  function handleNextMonth(): void {
    setMonth((m) => shiftMonth(m, 1));
  }

  function handleEntryDialogOpenChange(open: boolean): void {
    if (!open) setEntryDialogDate(null);
  }

  function handleEntrySaved(savedDate: string): void {
    setMonth(savedDate.slice(0, MONTH_STRING_LENGTH));
    setEntryDialogDate(null);
  }

  function handleSummaryDialogOpenChange(open: boolean): void {
    setSummaryDialogOpen(open);
  }

  function handleScheduleDialogOpenChange(open: boolean): void {
    setScheduleDialogOpen(open);
  }

  return {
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
  };
}
