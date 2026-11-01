export const SCHEDULE_DAY_TYPES = [
  'work',
  'off',
  'vacation',
  'childcare',
  'sick',
  'force_majeure',
] as const;

export const LEAVE_DAY_TYPES = ['vacation', 'childcare', 'sick', 'force_majeure'] as const;
export const HOURLY_LEAVE_DAY_TYPES = ['vacation', 'childcare', 'force_majeure'] as const;
export const PARTIAL_LEAVE_TYPES = ['childcare', 'force_majeure'] as const;
export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export const DEFAULT_LEAVE_HOURS = 8;
export const MAX_LEAVE_HOURS = 24;
export const LEAVE_HOURS_MAX_DECIMAL_PLACES = 2;
export const LEAVE_HOURS_PRECISION = 4;

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const SCHEDULE_ERRORS = {
  WORK_DAY_NEEDS_SHIFT: 'A work day needs both shiftStart and shiftEnd, or neither',
  SHIFT_BOUNDS_EQUAL: 'shiftStart and shiftEnd cannot be equal',
  INVALID_DATE: 'date must be in YYYY-MM-DD format',
  INVALID_MONTH: 'month must be in YYYY-MM format',
  LEAVE_NOT_ENABLED:
    'This kind of leave is not enabled: umowa o pracę, or an agency that pays it, is required',
  LEAVE_HOURS_OUT_OF_RANGE: 'leaveHours must be greater than 0 and at most 24',
  PARTIAL_LEAVE_NEEDS_TIMES: 'Partial leave needs a start and an end time that differ',
};
