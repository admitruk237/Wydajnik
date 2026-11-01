export const CONTRACT_SETTINGS_ROUTES = {
  ROOT: '/contract-settings',
  BONUSES: '/contract-settings/bonuses',
  BONUS_BY_ID: (id: string) => `/contract-settings/bonuses/${id}`,
} as const;

export const SETTLEMENT_PERIOD_OPTIONS = [1, 2, 3, 4, 6, 12] as const;

export const DEFAULT_SETTLEMENT_PERIOD_MONTHS = 3;
