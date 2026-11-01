import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  useDeleteScheduleDayMutation,
  useSaveScheduleMutation,
  useScheduleQuery,
  type ScheduleDay,
} from '@/entities/schedule';
import { entriesQueryKeyPrefix } from '@/entities/entry';
import { formatTimeInput } from '@/features/entry-form';
import {
  DEFAULT_SCHEDULE_MODE,
  DEFAULT_SHIFT_END,
  DEFAULT_SHIFT_START,
  LEAVE_MODE_OPTIONS,
  SCHEDULE_MODE_OPTIONS,
  UNDO_SHORTCUT_KEY,
} from './constants';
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
  buildMonthGrid,
  clearMonth,
  applyMode,
  diffDrafts,
  draftFromDays,
  fillWeekdays,
  isDraftEqual,
  hasLeaveHours,
  isDraftValid,
  setLeaveHours,
  setShiftTime,
  type ScheduleDraft,
  type ScheduleMode,
} from './scheduleDraft';

type ShiftField = 'shiftStart' | 'shiftEnd';

type ScheduleModeOption = (typeof SCHEDULE_MODE_OPTIONS | typeof LEAVE_MODE_OPTIONS)[number];

interface UseScheduleEditorResult {
  modeOptions: ScheduleModeOption[];
  selectedLeaveDay: ScheduleDay | null;
  grid: (string | null)[];
  draft: ScheduleDraft;
  isLoading: boolean;
  isSaving: boolean;
  canSave: boolean;
  selectedDay: ScheduleDay | null;
  defaultShiftStart: string;
  defaultShiftEnd: string;
  mode: ScheduleMode;
  isUndoAvailable: boolean;
  canReset: boolean;
  handleModeChange: (mode: ScheduleMode) => void;
  handleStrokeStart: (date: string) => void;
  handleStrokeEnter: (date: string) => void;
  handleDayActivate: (date: string) => void;
  handleUndo: () => void;
  handleReset: () => void;
  handleDefaultShiftStartChange: (value: string) => void;
  handleDefaultShiftEndChange: (value: string) => void;
  handleSelectedShiftChange: (field: ShiftField, value: string) => void;
  handleSelectedLeaveHoursChange: (value: string) => void;
  handleFillWeekdays: () => void;
  handleClearMonth: () => void;
  handleSave: () => Promise<void>;
}

export function useScheduleEditor(
  month: string,
  canUseLeave: boolean,
  onSaved: () => void
): UseScheduleEditorResult {
  const t = useTranslations('schedule');
  const queryClient = useQueryClient();
  const scheduleQuery = useScheduleQuery(month);
  const saveScheduleMutation = useSaveScheduleMutation();
  const deleteScheduleDayMutation = useDeleteScheduleDayMutation();

  const [history, setHistory] = useState<DraftHistory | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [mode, setMode] = useState<ScheduleMode>(DEFAULT_SCHEDULE_MODE);
  const isPainting = useRef(false);
  const lastPaintedDate = useRef<string | null>(null);
  const [defaultShiftStart, setDefaultShiftStart] = useState<string>(DEFAULT_SHIFT_START);
  const [defaultShiftEnd, setDefaultShiftEnd] = useState<string>(DEFAULT_SHIFT_END);
  const lastTimeEditKey = useRef<string | null>(null);

  const initialDraft = useMemo(
    () => draftFromDays(scheduleQuery.data?.days ?? []),
    [scheduleQuery.data]
  );
  const draft = history?.present ?? initialDraft;
  const grid = useMemo(() => buildMonthGrid(month), [month]);
  const defaultShift = useMemo(
    () => ({ start: defaultShiftStart, end: defaultShiftEnd }),
    [defaultShiftStart, defaultShiftEnd]
  );
  const selectedDay =
    selectedDate && draft[selectedDate]?.dayType === 'work' ? draft[selectedDate] : null;
  const selectedLeaveDay =
    selectedDate && hasLeaveHours(draft[selectedDate]) ? draft[selectedDate] : null;
  const modeOptions: ScheduleModeOption[] = canUseLeave
    ? [...SCHEDULE_MODE_OPTIONS.slice(0, 2), ...LEAVE_MODE_OPTIONS, SCHEDULE_MODE_OPTIONS[2]]
    : [...SCHEDULE_MODE_OPTIONS];
  const isSaving = saveScheduleMutation.isPending || deleteScheduleDayMutation.isPending;
  const canSave = !scheduleQuery.isPending && !isSaving && isDraftValid(draft);
  const isUndoAvailable = history !== null && canUndo(history);
  const canReset = !isDraftEqual(draft, initialDraft);

  const updateHistory = useCallback(
    (transform: (current: DraftHistory) => DraftHistory) => {
      lastTimeEditKey.current = null;
      setHistory((previous) => transform(previous ?? createHistory(initialDraft)));
    },
    [initialDraft]
  );

  const paintDate = useCallback(
    (date: string) => {
      setHistory((previous) => {
        const current = previous ?? createHistory(initialDraft);
        return replacePresent(current, applyMode(current.present, [date], mode, defaultShift));
      });
    },
    [initialDraft, mode, defaultShift]
  );

  const selectIfEditableMode = useCallback(
    (date: string) => {
      if (mode === 'work' || mode === 'vacation' || mode === 'childcare') setSelectedDate(date);
    },
    [mode]
  );

  const handleStrokeEnd = useCallback(() => {
    isPainting.current = false;
    setHistory((previous) => (previous ? endStroke(previous) : previous));
    if (lastPaintedDate.current) selectIfEditableMode(lastPaintedDate.current);
  }, [selectIfEditableMode]);

  const handleStrokeStart = useCallback(
    (date: string) => {
      function finishStroke() {
        window.removeEventListener('pointerup', finishStroke);
        window.removeEventListener('pointercancel', finishStroke);
        handleStrokeEnd();
      }
      updateHistory(beginStroke);
      isPainting.current = true;
      lastPaintedDate.current = date;
      paintDate(date);
      window.addEventListener('pointerup', finishStroke);
      window.addEventListener('pointercancel', finishStroke);
    },
    [updateHistory, paintDate, handleStrokeEnd]
  );

  const handleStrokeEnter = useCallback(
    (date: string) => {
      if (!isPainting.current) return;
      lastPaintedDate.current = date;
      paintDate(date);
    },
    [paintDate]
  );

  const handleDayActivate = useCallback(
    (date: string) => {
      updateHistory((current) =>
        recordChange(current, applyMode(current.present, [date], mode, defaultShift))
      );
      selectIfEditableMode(date);
    },
    [updateHistory, mode, defaultShift, selectIfEditableMode]
  );

  const handleUndo = useCallback(() => {
    lastTimeEditKey.current = null;
    setHistory((previous) => (previous ? undo(previous) : previous));
  }, []);

  function handleReset() {
    updateHistory((current) => recordChange(current, initialDraft));
  }

  function handleModeChange(nextMode: ScheduleMode) {
    setMode(nextMode);
  }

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

  function handleDefaultShiftStartChange(value: string) {
    setDefaultShiftStart(formatTimeInput(value));
  }

  function handleDefaultShiftEndChange(value: string) {
    setDefaultShiftEnd(formatTimeInput(value));
  }

  function handleSelectedShiftChange(field: ShiftField, value: string) {
    if (!selectedDate) return;
    const next = setShiftTime(draft, selectedDate, field, formatTimeInput(value));
    const editKey = `${selectedDate}:${field}`;
    const isContinuingEdit = lastTimeEditKey.current === editKey;
    setHistory((previous) => {
      const current = previous ?? createHistory(initialDraft);
      return isContinuingEdit ? replacePresent(current, next) : recordChange(current, next);
    });
    lastTimeEditKey.current = editKey;
  }

  function handleSelectedLeaveHoursChange(value: string) {
    if (!selectedDate) return;
    const parsed = value.trim() === '' ? null : Number(value.replace(',', '.'));
    const leaveHours = parsed !== null && Number.isFinite(parsed) ? parsed : null;
    const next = setLeaveHours(draft, selectedDate, leaveHours);
    const editKey = `${selectedDate}:leaveHours`;
    const isContinuingEdit = lastTimeEditKey.current === editKey;
    setHistory((previous) => {
      const current = previous ?? createHistory(initialDraft);
      return isContinuingEdit ? replacePresent(current, next) : recordChange(current, next);
    });
    lastTimeEditKey.current = editKey;
  }

  function handleFillWeekdays() {
    updateHistory((current) =>
      recordChange(current, fillWeekdays(current.present, month, defaultShift))
    );
  }

  function handleClearMonth() {
    updateHistory((current) => recordChange(current, clearMonth(current.present, month)));
    setSelectedDate(null);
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
    modeOptions,
    selectedLeaveDay,
    grid,
    draft,
    isLoading: scheduleQuery.isPending,
    isSaving,
    canSave,
    selectedDay,
    defaultShiftStart,
    defaultShiftEnd,
    mode,
    isUndoAvailable,
    canReset,
    handleModeChange,
    handleStrokeStart,
    handleStrokeEnter,
    handleDayActivate,
    handleUndo,
    handleReset,
    handleDefaultShiftStartChange,
    handleDefaultShiftEndChange,
    handleSelectedShiftChange,
    handleSelectedLeaveHoursChange,
    handleFillWeekdays,
    handleClearMonth,
    handleSave,
  };
}
