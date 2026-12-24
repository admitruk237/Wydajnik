import type { ContractFormInput, SettingsFormInput } from './schema';

export const MAX_THRESHOLDS = 12;
export const THRESHOLD_GAP = 0.01;
export const THRESHOLD_WIDTH = 10;
export const FALLBACK_THRESHOLD_RATE = 25;
export const AKORD_RATE_STEP = '0.0001';

const DEFAULT_MINIMUM_WAGE = 4806;

export const EMPTY_SETTINGS_FORM: SettingsFormInput = {
  productivityMeasure: 'points',
  paymentType: 'per_hour',
  nightBonusEnabled: false,
  nightBonusRate: '',
  housingBonusEnabled: false,
  housingBonusAmount: '',
  agencyPaysVacation: false,
  vacationHourlyRate: '',
  agencyPaysSickLeave: false,
  sickLeavePercent: '',
  thresholds: [],
};

export const DEFAULT_SETTINGS_FORM: SettingsFormInput = {
  ...EMPTY_SETTINGS_FORM,
  thresholds: [
    { minValue: '0', maxValue: '145.99', rate: '28' },
    { minValue: '146', maxValue: '155.99', rate: '30' },
    { minValue: '156', maxValue: '999', rate: '33' },
  ],
};

export const EMPTY_CONTRACT_FORM: ContractFormInput = {
  monthlySalary: '',
  minimumWage: '',
  isUnder26: false,
  ppkEnabled: false,
  elevatedTaxCosts: false,
  akordThresholds: [],
};

export const DEFAULT_CONTRACT_FORM: ContractFormInput = {
  ...EMPTY_CONTRACT_FORM,
  minimumWage: String(DEFAULT_MINIMUM_WAGE),
  akordThresholds: [
    { minValue: '0', maxValue: '99.99', rate: '0' },
    { minValue: '100', maxValue: '149.99', rate: '0.05' },
    { minValue: '150', maxValue: '999999', rate: '0.06' },
  ],
};
