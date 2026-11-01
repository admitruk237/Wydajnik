export interface AkordThreshold {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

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
  akordThresholds: AkordThreshold[];
  customBonuses: CustomBonus[];
  settlementPeriodMonths: number;
}

export interface UpdateContractSettingsDto {
  monthlySalary?: number;
  minimumWage?: number;
  isUnder26?: boolean;
  ppkEnabled?: boolean;
  elevatedTaxCosts?: boolean;
  akordThresholds?: AkordThreshold[];
  settlementPeriodMonths?: number;
}

export interface CreateCustomBonusDto {
  name: string;
  amount: number;
}
