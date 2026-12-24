import type { Threshold } from '@/shared/types/pay';

export interface CustomBonus {
  id: string;
  name: string;
  amount: number;
}

export interface ContractSettings {
  monthlySalary: number;
  minimumWage: number;
  isUnder26: boolean;
  ppkEnabled: boolean;
  elevatedTaxCosts: boolean;
  akordThresholds: Threshold[];
  customBonuses: CustomBonus[];
  settlementPeriodMonths: number;
}

export type UpdateContractSettingsDto = Partial<Omit<ContractSettings, 'customBonuses'>>;

export interface CreateCustomBonusDto {
  name: string;
  amount: number;
}
