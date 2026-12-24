import type { PaymentType, Threshold } from '@/shared/types/pay';

export type ProductivityMeasure = 'points' | 'packages';
export type EmploymentType = 'zlecenie' | 'umowa_o_prace';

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
  thresholds: Threshold[];
}

export type UpdateSettingsDto = Partial<UserSettings>;
