export const ENTRY_ROUTES = {
  ROOT: '/entries',
  SUMMARY: '/entries/summary',
  BY_ID: (id: string) => `/entries/${id}`,
} as const;
