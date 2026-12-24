export const CONTRACT_SETTINGS_ROUTES = {
  ROOT: '/contract-settings',
  BONUSES: '/contract-settings/bonuses',
  BONUS_BY_ID: (id: string) => `/contract-settings/bonuses/${id}`,
} as const;
