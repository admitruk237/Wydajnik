const FULL_HOUR_SUFFIX = ':00';
const SHIFT_SEPARATOR = '–';
const WRAP_OPPORTUNITY = '​';

function compactTime(time: string): string {
  return time.endsWith(FULL_HOUR_SUFFIX) ? time.slice(0, 2) : time;
}

export function formatShiftLabel(start: string, end: string): string {
  return `${compactTime(start)}${SHIFT_SEPARATOR}${compactTime(end)}`;
}

export const NO_PARTIAL_LEAVE = {
  partialLeaveType: null,
  partialLeaveStart: null,
  partialLeaveEnd: null,
} as const;

export function shiftKey(start: string, end: string): string {
  return `${start}-${end}`;
}

export function wrapShiftLabel(label: string): string {
  return label.replace(SHIFT_SEPARATOR, `${SHIFT_SEPARATOR}${WRAP_OPPORTUNITY}`);
}
