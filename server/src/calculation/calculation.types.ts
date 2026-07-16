export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';

export interface ThresholdDef {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface CalcSettings {
  paymentType: PaymentType;
  nightBonusEnabled: boolean;
  nightBonusRate: number;
  housingBonusEnabled: boolean;
  housingBonusAmount: number;
  thresholds: ThresholdDef[];
}

export interface DailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
}

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
}

export interface MonthlySummary {
  totalValue: number;
  totalHours: number;
  totalNightHours: number;
  totalOvertimeDayHours: number;
  totalOvertimeNightHours: number;
  customBonusesTotal: number;
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
}

export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  nextThreshold: ThresholdDef | null;
  productivity: number | null;
  paymentType: PaymentType;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
}

export interface ContractCalcSettings {
  grossRate: number;
  nightBonusRate: number;
  overtimeDayRate: number;
  overtimeNightRate: number;
  akordThresholds: ThresholdDef[];
}

export interface ContractDailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
}
