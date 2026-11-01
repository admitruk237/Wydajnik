export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';
export type EmploymentType = 'zlecenie' | 'umowa_o_prace';

export interface ThresholdDef {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface UserSettings {
  productivityMeasure: ProductivityMeasure;
  paymentType: PaymentType;
  currency: string;
  employmentType: EmploymentType;
  nightBonusEnabled: boolean;
  nightBonusRate: number;
  housingBonusEnabled: boolean;
  housingBonusAmount: number;
  agencyPaysVacation: boolean;
  vacationHourlyRate: number;
  agencyPaysSickLeave: boolean;
  sickLeavePercent: number;
  language: string;
  thresholds: ThresholdDef[];
}

export type UpdateSettingsDto = Partial<UserSettings>;
