import { useCallback, useEffect, useState } from 'react';
import type { DailyEntryRow } from '@/entities/entry';
import { defaultDate } from '@/features/entry-form';
import { useClientValue } from '@/shared/hooks/useClientValue';
import { hasAddEntryAction, withoutAction } from './addEntryAction';

export interface UseDashboardDialogsResult {
  entryDate: string | null;
  isSummaryOpen: boolean;
  isScheduleOpen: boolean;
  openEntry: () => void;
  closeEntry: () => void;
  editDay: (date: string) => void;
  setSummaryOpen: (open: boolean) => void;
  setScheduleOpen: (open: boolean) => void;
  openSchedule: () => void;
}

function readAddEntryRequested(): boolean {
  return hasAddEntryAction(window.location.search);
}

export function useDashboardDialogs(days: DailyEntryRow[] | undefined): UseDashboardDialogsResult {
  const [entryDate, setEntryDate] = useState<string | null>(null);
  const [isSummaryOpen, setSummaryOpen] = useState(false);
  const [isScheduleOpen, setScheduleOpen] = useState(false);
  const [isAddEntryHandled, setIsAddEntryHandled] = useState(false);
  const isAddEntryRequested = useClientValue(readAddEntryRequested, false);

  if (isAddEntryRequested && !isAddEntryHandled) {
    setIsAddEntryHandled(true);
    setEntryDate(defaultDate());
  }

  useEffect(() => {
    if (!isAddEntryRequested) return;
    const { search, pathname, hash } = window.location;
    window.history.replaceState(null, '', `${pathname}${withoutAction(search)}${hash}`);
  }, [isAddEntryRequested]);

  const editDay = useCallback(
    (date: string) => {
      const isSummary = days?.find((day) => day.date === date)?.startTime === null;
      if (isSummary) setSummaryOpen(true);
      else setEntryDate(date);
    },
    [days]
  );
  const openSchedule = useCallback(() => setScheduleOpen(true), []);

  return {
    entryDate,
    isSummaryOpen,
    isScheduleOpen,
    openEntry: () => setEntryDate(defaultDate()),
    closeEntry: () => setEntryDate(null),
    editDay,
    setSummaryOpen,
    setScheduleOpen,
    openSchedule,
  };
}
