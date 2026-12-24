import { useCallback, useRef, useState } from 'react';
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
  clearMonth,
  fillWeekdays,
  isDraftEqual,
  type ScheduleBrush,
  type ScheduleDraft,
} from './scheduleDraft';
import { useUndoShortcut } from './useUndoShortcut';

interface UseDraftPaintingParams {
  month: string;
  initialDraft: ScheduleDraft;
  brush: ScheduleBrush | null;
}

export interface UseDraftPaintingResult {
  draft: ScheduleDraft;
  isUndoAvailable: boolean;
  canReset: boolean;
  handleStrokeStart: (date: string) => void;
  handleStrokeEnter: (date: string) => void;
  handleDayActivate: (date: string) => void;
  handleUndo: () => void;
  handleReset: () => void;
  handleFillWeekdays: () => void;
  handleClearMonth: () => void;
}

export function useDraftPainting({
  month,
  initialDraft,
  brush,
}: UseDraftPaintingParams): UseDraftPaintingResult {
  const [history, setHistory] = useState<DraftHistory | null>(null);
  const isPainting = useRef(false);
  const draft = history?.present ?? initialDraft;

  const updateHistory = useCallback(
    (transform: (current: DraftHistory) => DraftHistory) => {
      setHistory((previous) => transform(previous ?? createHistory(initialDraft)));
    },
    [initialDraft]
  );

  const changeDraft = useCallback(
    (change: (current: ScheduleDraft) => ScheduleDraft) => {
      updateHistory((current) => recordChange(current, change(current.present)));
    },
    [updateHistory]
  );

  const paintDate = useCallback(
    (date: string) => {
      if (!brush) return;
      updateHistory((current) =>
        replacePresent(current, applyBrush(current.present, [date], brush))
      );
    },
    [updateHistory, brush]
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
      if (brush) changeDraft((current) => applyBrush(current, [date], brush));
    },
    [changeDraft, brush]
  );

  const handleUndo = useCallback(() => {
    setHistory((previous) => (previous ? undo(previous) : previous));
  }, []);
  useUndoShortcut(handleUndo);

  return {
    draft,
    isUndoAvailable: history !== null && canUndo(history),
    canReset: !isDraftEqual(draft, initialDraft),
    handleStrokeStart,
    handleStrokeEnter,
    handleDayActivate,
    handleUndo,
    handleReset: () => changeDraft(() => initialDraft),
    handleFillWeekdays: () => {
      if (brush) changeDraft((current) => fillWeekdays(current, month, brush));
    },
    handleClearMonth: () => changeDraft((current) => clearMonth(current, month)),
  };
}
