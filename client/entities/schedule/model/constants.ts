export const SCHEDULE_ROUTES = {
  ROOT: '/schedule',
  BY_DATE: (date: string) => `/schedule/${date}`,
} as const;
