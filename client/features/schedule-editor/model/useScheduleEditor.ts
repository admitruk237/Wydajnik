import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  shiftKey,
  useDeleteScheduleDayMutation,
  useSaveScheduleMutation,
  useScheduleQuery,
} from '@/entities/schedule';
import { entriesQueryKeyPrefix } from '@/entities/entry';
import { formatTimeInput } from '@/shared/lib/timeInput';
import { UNDO_SHORTCUT_KEY } from './constants';
import {
  beginStroke,
  canUndo,
  createHistory,
  endStroke,
  recordChange,
  replacePresent,
  undo,
  type DraftHistory,
} from './draftHistory';
import {
  applyBrush,
  buildMonthGrid,
  clearMonth,
  collectShiftStamps,
  diffDrafts,
  draftFromDays,
  fillWeekdays,
  isDraftEqual,
  isDraftValid,
  isValidShiftTimes,
  type ScheduleBrush,
  type ScheduleDraft,
  type ShiftTimes,
} from './scheduleDraft';
import { getShiftDuration, type ShiftDuration } from '@/shared/lib/shiftDuration';

const EMPTY_SHIFT: ShiftTimes = { start: '', end: '' };

interface UseScheduleEditorResult {
  grid: (string | null)[];
  draft: ScheduleDraft;
  stamps: ShiftTimes[];
  brush: ScheduleBrush | null;
  isShiftTimeRequired: boolean;
  isCustomFormOpen: boolean;
  customShift: ShiftTimes;
  customShiftDuration: ShiftDuration | null;
  canAddCustomShift: boolean;
  canFillWeekdays: boolean;
  isLoading: boolean;
  isSaving: boolean;
  canSave: boolean;
  isUndoAvailable: boolean;
  canReset: boolean;
  handleBrushSelect: (brush: ScheduleBrush) => void;
  handleCustomFormToggle: () => void;
  handleCustomStartChange: (value: string) => void;
  handleCustomEndChange: (value: string) => void;
  handleCustomShiftAdd: () => void;
  handleStrokeStart: (date: string) => void;
  handleStrokeEnter: (date: string) => void;
  handleDayActivate: (date: string) => void;
  handleUndo: () => void;
  handleReset: () => void;
  handleFillWeekdays: () => void;
  handleClearMonth: () => void;
  handleSave: () => Promise<void>;
}

function previousMonthOf(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function uniqueStamps(stamps: ShiftTimes[]): ShiftTimes[] {
  const seen = new Set<string>();
  return stamps.filter((stamp) => {
    const key = shiftKey(stamp.start, stamp.end);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function defaultBrush(stamps: ShiftTimes[], isShiftTimeRequired: boolean): ScheduleBrush | null {
  if (stamps.length > 0) return { kind: 'shift', ...stamps[0] };
  return isShiftTimeRequired ? null : { kind: 'work' };
}

export function useScheduleEditor(
  month: string,
  isShiftTimeRequired: boolean,
  onSaved: () => void
): UseScheduleEditorResult {
  const t = useTranslations('schedule');
  const queryClient = useQueryClient();
  const scheduleQuery = useScheduleQuery(month);
  const previousMonthQuery = useScheduleQuery(previousMonthOf(month));
  const saveScheduleMutation = useSaveScheduleMutation();
  const deleteScheduleDayMutation = useDeleteScheduleDayMutation();

  const [history, setHistory] = useState<DraftHistory | null>(null);
  const [selectedBrush, setSelectedBrush] = useState<ScheduleBrush | null>(null);
  const [customStamps, setCustomStamps] = useState<ShiftTimes[]>([]);
  const [customShift, setCustomShift] = useState<ShiftTimes>(EMPTY_SHIFT);
  const [customFormChoice, setCustomFormChoice] = useState<boolean | null>(null);
  const isPainting = useRef(false);

  const initialDraft = useMemo(
    () => draftFromDays(scheduleQuery.data?.days ?? []),
    [scheduleQuery.data]
  );
  const draft = history?.present ?? initialDraft;
  const grid = useMemo(() => buildMonthGrid(month), [month]);
  const stamps = useMemo(
    () =>
      uniqueStamps([
        ...collectShiftStamps([
          ...Object.values(initialDraft),
          ...(previousMonthQuery.data?.days ?? []),
        ]),
        ...customStamps,
      ]),
    [initialDraft, previousMonthQuery.data, customStamps]
  );
  const brush = selectedBrush ?? defaultBrush(stamps, isShiftTimeRequired);
  const isCustomFormOpen = customFormChoice ?? (stamps.length === 0 && isShiftTimeRequired);
  const customShiftDuration = getShiftDuration(customShift.start, customShift.end);
  const canAddCustomShift = isValidShiftTimes(customShift);
  const canFillWeekdays = brush?.kind === 'shift' || brush?.kind === 'work';
  const isSaving = saveScheduleMutation.isPending || deleteScheduleDayMutation.isPending;
  const canSave =
    !scheduleQuery.isPending && !isSaving && isDraftValid(draft, isShiftTimeRequired);
  const isUndoAvailable = history !== null && canUndo(history);
  const canReset = !isDraftEqual(draft, initialDraft);

  const updateHistory = useCallback(
    (transform: (current: DraftHistory) => DraftHistory) => {
      setHistory((previous) => transform(previous ?? createHistory(initialDraft)));
    },
    [initialDraft]
  );

  const paintDate = useCallback(
    (date: string) => {
      if (!brush) return;
      setHistory((previous) => {
        const current = previous ?? createHistory(initialDraft);
        return replacePresent(current, applyBrush(current.present, [date], brush));
      });
    },
    [initialDraft, brush]
  );

  const handleStrokeStart = useCallback(
    (date: string) => {
      if (!brush) return;
      function finishStroke() {
        window.removeEventListener('pointerup', finishStroke);
        window.removeEventListener('pointercancel', finishStroke);
        isPainting.current = false;
        setHistory((previous) => (previous ? endStroke(previous) : previous));
      }
      updateHistory(beginStroke);
      isPainting.current = true;
      paintDate(date);
      window.addEventListener('pointerup', finishStroke);
      window.addEventListener('pointercancel', finishStroke);
    },
    [brush, updateHistory, paintDate]
  );

  const handleStrokeEnter = useCallback(
    (date: string) => {
      if (isPainting.current) paintDate(date);
    },
    [paintDate]
  );

  const handleDayActivate = useCallback(
    (date: string) => {
      if (!brush) return;
      updateHistory((current) => recordChange(current, applyBrush(current.present, [date], brush)));
    },
    [updateHistory, brush]
  );

  const handleUndo = useCallback(() => {
    setHistory((previous) => (previous ? undo(previous) : previous));
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const isUndoShortcut =
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        event.key.toLowerCase() === UNDO_SHORTCUT_KEY;
      if (!isUndoShortcut || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      handleUndo();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo]);

  function handleBrushSelect(nextBrush: ScheduleBrush) {
    setSelectedBrush(nextBrush);
  }

  function handleCustomFormToggle() {
    setCustomFormChoice(!isCustomFormOpen);
  }

  function handleCustomStartChange(value: string) {
    setCustomShift((current) => ({ ...current, start: formatTimeInput(value) }));
  }

  function handleCustomEndChange(value: string) {
    setCustomShift((current) => ({ ...current, end: formatTimeInput(value) }));
  }

  function handleCustomShiftAdd() {
    if (!canAddCustomShift) return;
    setCustomStamps((current) => [...current, customShift]);
    setSelectedBrush({ kind: 'shift', ...customShift });
    setCustomShift(EMPTY_SHIFT);
    setCustomFormChoice(false);
  }

  function handleReset() {
    updateHistory((current) => recordChange(current, initialDraft));
  }

  function handleFillWeekdays() {
    if (!brush) return;
    updateHistory((current) => recordChange(current, fillWeekdays(current.present, month, brush)));
  }

  function handleClearMonth() {
    updateHistory((current) => recordChange(current, clearMonth(current.present, month)));
  }

  async function handleSave() {
    const { upserts, deletes } = diffDrafts(initialDraft, draft);
    try {
      await Promise.all([
        upserts.length > 0 ? saveScheduleMutation.mutateAsync({ days: upserts }) : null,
        ...deletes.map((date) => deleteScheduleDayMutation.mutateAsync(date)),
      ]);
      await queryClient.invalidateQueries({ queryKey: entriesQueryKeyPrefix });
      toast.success(t('saveSuccess'));
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  return {
    grid,
    draft,
    stamps,
    brush,
    isShiftTimeRequired,
    isCustomFormOpen,
    customShift,
    customShiftDuration,
    canAddCustomShift,
    canFillWeekdays,
    isLoading: scheduleQuery.isPending,
    isSaving,
    canSave,
    isUndoAvailable,
    canReset,
    handleBrushSelect,
    handleCustomFormToggle,
    handleCustomStartChange,
    handleCustomEndChange,
    handleCustomShiftAdd,
    handleStrokeStart,
    handleStrokeEnter,
    handleDayActivate,
    handleUndo,
    handleReset,
    handleFillWeekdays,
    handleClearMonth,
    handleSave,
  };
}
