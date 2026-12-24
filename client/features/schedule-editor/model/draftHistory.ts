import { MAX_HISTORY_STEPS } from './constants';
import { isDraftEqual, type ScheduleDraft } from './scheduleDraft';

export interface DraftHistory {
  past: ScheduleDraft[];
  present: ScheduleDraft;
}

export function createHistory(present: ScheduleDraft): DraftHistory {
  return { past: [], present };
}

function pushPast(past: ScheduleDraft[], draft: ScheduleDraft): ScheduleDraft[] {
  return [...past, draft].slice(-MAX_HISTORY_STEPS);
}

export function recordChange(history: DraftHistory, next: ScheduleDraft): DraftHistory {
  if (isDraftEqual(history.present, next)) return history;
  return { past: pushPast(history.past, history.present), present: next };
}

export function beginStroke(history: DraftHistory): DraftHistory {
  return {
    past: pushPast(history.past, history.present),
    present: history.present,
  };
}

export function replacePresent(history: DraftHistory, next: ScheduleDraft): DraftHistory {
  return { ...history, present: next };
}

export function endStroke(history: DraftHistory): DraftHistory {
  const lastPast = history.past[history.past.length - 1];
  if (!lastPast || !isDraftEqual(lastPast, history.present)) return history;
  return { past: history.past.slice(0, -1), present: history.present };
}

export function undo(history: DraftHistory): DraftHistory {
  const previous = history.past[history.past.length - 1];
  if (!previous) return history;
  return { past: history.past.slice(0, -1), present: previous };
}

export function canUndo(history: DraftHistory): boolean {
  return history.past.length > 0;
}
