export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';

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
  nightBonusEnabled: boolean;
  nightBonusRate: number;
  housingBonusEnabled: boolean;
  housingBonusAmount: number;
  language: string;
  thresholds: ThresholdDef[];
}

export interface UpdateSettingsDto extends Partial<UserSettings> {}
