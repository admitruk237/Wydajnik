export const SCHEDULE_ROUTES = {
  ROOT: '/schedule',
  BY_DATE: (date: string) => `/schedule/${date}`,
} as const;

export const NO_PARTIAL_LEAVE = {
  partialLeaveType: null,
  partialLeaveStart: null,
  partialLeaveEnd: null,
} as const;
