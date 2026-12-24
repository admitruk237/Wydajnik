import { useState } from 'react';
import { useScheduleQuery } from '@/entities/schedule';
import { useMeQuery } from '@/entities/user';
import type { DailyEntryRow } from '@/entities/entry';
import { FIRST_STEPS_DISMISSED_STORAGE_KEY, FIRST_STEPS_DISMISSED_VALUE } from './constants';
import {
  buildFirstStepsChecklist,
  isFirstStepsVisible,
  type FirstStepsChecklist,
} from './checklist';

function readDismissed(): boolean {
  try {
    return localStorage.getItem(FIRST_STEPS_DISMISSED_STORAGE_KEY) === FIRST_STEPS_DISMISSED_VALUE;
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  try {
    localStorage.setItem(FIRST_STEPS_DISMISSED_STORAGE_KEY, FIRST_STEPS_DISMISSED_VALUE);
  } catch {
    return;
  }
}

interface Params {
  month: string;
  days: DailyEntryRow[] | null;
  enabled: boolean;
}

export interface UseFirstStepsResult {
  isVisible: boolean;
  checklist: FirstStepsChecklist;
  handleDismiss: () => void;
}

export function useFirstSteps({ month, days, enabled }: Params): UseFirstStepsResult {
  const [isDismissed, setIsDismissed] = useState<boolean>(readDismissed);
  const scheduleQuery = useScheduleQuery(month, { enabled: enabled && days !== null });
  const { data: currentUser } = useMeQuery();
  const isNewUser = currentUser?.hasEntries === false;

  const checklist = buildFirstStepsChecklist(days ?? [], scheduleQuery.data?.days.length ?? 0);

  function handleDismiss(): void {
    writeDismissed();
    setIsDismissed(true);
  }

  return {
    isVisible: enabled && days !== null && isFirstStepsVisible(checklist, isDismissed, isNewUser),
    checklist,
    handleDismiss,
  };
}
