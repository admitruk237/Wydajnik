import type { ScheduleBrush } from './scheduleDraft';

export function isSameBrush(a: ScheduleBrush | null, b: ScheduleBrush): boolean {
  if (!a || a.kind !== b.kind) return false;
  if (a.kind === 'shift' && b.kind === 'shift') return a.start === b.start && a.end === b.end;
  return true;
}
