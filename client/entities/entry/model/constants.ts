export const ENTRY_ROUTES = {
  ROOT: '/entries',
  SUMMARY: '/entries/summary',
  BY_ID: (id: string) => `/entries/${id}`,
  DAY_OFF_PAYOUT: (id: string) => `/entries/${id}/day-off-payout`,
} as const;
