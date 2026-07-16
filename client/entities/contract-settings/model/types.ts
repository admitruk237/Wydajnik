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
  grossRate: number;
  nightBonusRate: number;
  overtimeDayRate: number;
  overtimeNightRate: number;
  akordThresholds: AkordThreshold[];
  customBonuses: CustomBonus[];
}

export interface UpdateContractSettingsDto {
  grossRate?: number;
  nightBonusRate?: number;
  overtimeDayRate?: number;
  overtimeNightRate?: number;
  akordThresholds?: AkordThreshold[];
}

export interface CreateCustomBonusDto {
  name: string;
  amount: number;
}
