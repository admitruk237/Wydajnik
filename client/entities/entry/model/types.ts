// Local mirrors of settings' ThresholdDef/PaymentType shapes — entities must
// not import from other entities (see .claude/rules/entities.md), so these
// stay duplicated here rather than reaching into `@/entities/settings`.
export type PaymentType = 'per_hour' | 'per_package';

export interface ThresholdDef {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  dayOffWorkPay: number;
  total: number;
}

export interface SettlementPeriod {
  startMonth: string;
  endMonth: string;
  dayOffHours: number;
  dayOffWorkPay: number;
  payoutAfter: string;
}

export interface PendingDayOffPayout {
  entryId: string;
  date: string;
  hours: number;
  amount: number;
}

export interface DayOffPayoutResult {
  paidMonth: string;
  amount: number;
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
  netTotal: number | null;
  totalDayOffHours: number;
  dayOffWorkPay: number;
  settlementPeriod: SettlementPeriod | null;
  vacationHours: number;
  childcareHours: number;
  sickDays: number;
  variableRate: number;
  leaveSupplement: number;
  sickDeduction: number;
  sickPay: number;
  forceMajeureHours: number;
  forceMajeureDeduction: number;
  forceMajeurePay: number;
  dayOffPayoutTotal: number;
  pendingDayOffPayouts: PendingDayOffPayout[];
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

export interface DailyEntryRow {
  id: string;
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
  startTime: string | null;
  endTime: string | null;
  isDayOffWork: boolean;
  dayOffHours: number;
  scheduledShiftStart: string | null;
  scheduledShiftEnd: string | null;
  result: DailyResult;
}

export interface MonthResponse {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  widgets: WidgetData;
}

export interface UpsertEntryDto {
  date: string;
  totalValue: number;
  startTime: string;
  endTime: string;
}

export interface CreateSummaryEntryDto {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
}

export interface CreateSummaryEntryResult {
  id: string;
  date: string;
}
