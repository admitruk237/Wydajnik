export const HISTORY_START_DATE = '1970-01-01';
export const REGULAR_SHIFT_HOURS = 8;
export const MIN_SUMMARY_HOURS = 0.01;
export const PERCENT_DIVISOR = 100;

export const ENTRY_ERRORS = {
  NOT_FOUND: 'Entry not found',
  NOT_DAY_OFF_WORK: 'This entry is not work on a day off',
  DAY_OFF_ALREADY_PAID: 'This day off has already been marked as paid',
  DAY_OFF_NEEDS_CONTRACT: 'Day-off payouts apply only to umowa o pracę',
  SHIFT_BOUNDS_EQUAL: 'Start and end time of a shift cannot be equal',
  NIGHT_HOURS_EXCEED_WORKED: 'nightHours cannot exceed hoursWorked',
  MANAGERIAL_HOURS_EXCEED_WORKED: 'managerialHours cannot exceed hoursWorked',
};
