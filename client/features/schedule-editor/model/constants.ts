export const DEFAULT_SHIFT_START = '08:00';
export const DEFAULT_SHIFT_END = '16:00';
export const SHIFT_TIME_PLACEHOLDER_START = '08:00';
export const SHIFT_TIME_PLACEHOLDER_END = '16:00';
export const DAYS_IN_WEEK = 7;
export const WEEKDAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const;
export const LAST_WORKING_WEEKDAY_INDEX = 4;
export const SHIFT_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const SHIFT_TIME_MAX_LENGTH = 5;
export const MAX_HISTORY_STEPS = 100;
export const UNDO_SHORTCUT_KEY = 'z';
export const DEFAULT_SCHEDULE_MODE = 'work';
export const DEFAULT_LEAVE_HOURS = 8;
export const MAX_LEAVE_HOURS = 24;
export const LEAVE_HOURS_STEP = 0.5;
export const SCHEDULE_MODE_OPTIONS = [
  { value: 'work', labelKey: 'modeWork' },
  { value: 'off', labelKey: 'modeOff' },
  { value: 'clear', labelKey: 'modeClear' },
] as const;
export const LEAVE_MODE_OPTIONS = [
  { value: 'vacation', labelKey: 'modeVacation' },
  { value: 'childcare', labelKey: 'modeChildcare' },
  { value: 'sick', labelKey: 'modeSick' },
] as const;
