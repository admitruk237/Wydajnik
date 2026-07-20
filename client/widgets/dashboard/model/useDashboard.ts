import { useState } from 'react';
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
import { useSettingsQuery, type UserSettings } from '@/entities/settings';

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
  entryDialogDate: string | null;
  summaryDialogOpen: boolean;
  handleAddEntry: () => void;
  handleOpenSummary: () => void;
  handleEditDay: (date: string) => void;
  handlePrevMonth: () => void;
  handleNextMonth: () => void;
  handleEntryDialogOpenChange: (open: boolean) => void;
  handleSummaryDialogOpenChange: (open: boolean) => void;
}

export function useDashboard(): UseDashboardResult {
  const { isReady } = useAuthGuard('onboarded');

  const [month, setMonth] = useState(() => currentMonthString(new Date()));
  const [entryDialogDate, setEntryDialogDate] = useState<string | null>(null);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState<boolean>(false);

  const entriesQuery = useMonthQuery(month, { enabled: isReady });
  const settingsQuery = useSettingsQuery({ enabled: isReady });
  const loading = !isReady || entriesQuery.isPending || settingsQuery.isPending;
  const data = entriesQuery.data ?? null;
  const settings = settingsQuery.data ?? null;

  const today = new Date();
  const todayStr = todayDateString(today);
  const isCurrentMonth = month === currentMonthString(today);
  const showBufferWidgets = isCurrentMonth && isInLastThreeDaysOfMonth(todayStr);
  const remainingDays = remainingWorkingDays(todayStr);

  function handleAddEntry(): void {
    setEntryDialogDate(defaultDate());
  }

  function handleOpenSummary(): void {
    setSummaryDialogOpen(true);
  }

  function handleEditDay(date: string): void {
    const day = data?.days.find((d) => d.date === date);
    if (day?.startTime === null) {
      setSummaryDialogOpen(true);
    } else {
      setEntryDialogDate(date);
    }
  }

  function handlePrevMonth(): void {
    setMonth((m) => shiftMonth(m, -1));
  }

  function handleNextMonth(): void {
    setMonth((m) => shiftMonth(m, 1));
  }

  function handleEntryDialogOpenChange(open: boolean): void {
    if (!open) setEntryDialogDate(null);
  }

  function handleSummaryDialogOpenChange(open: boolean): void {
    setSummaryDialogOpen(open);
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
    entryDialogDate,
    summaryDialogOpen,
    handleAddEntry,
    handleOpenSummary,
    handleEditDay,
    handlePrevMonth,
    handleNextMonth,
    handleEntryDialogOpenChange,
    handleSummaryDialogOpenChange,
  };
}
