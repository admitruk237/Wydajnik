export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const INVALID_DATE_MESSAGE = 'date must be in YYYY-MM-DD format';
export const INVALID_MONTH_MESSAGE = 'month must be in YYYY-MM format';
export const INVALID_TIME_MESSAGE = '$property must be in HH:mm format';
