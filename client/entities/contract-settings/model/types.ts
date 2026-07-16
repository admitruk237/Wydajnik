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
  akordThresholds: AkordThreshold[];
  customBonuses: CustomBonus[];
}

export interface UpdateContractSettingsDto {
  monthlySalary?: number;
  minimumWage?: number;
  isUnder26?: boolean;
  ppkEnabled?: boolean;
  akordThresholds?: AkordThreshold[];
}

export interface CreateCustomBonusDto {
  name: string;
  amount: number;
}
