import type { PaymentType, Threshold } from '@/shared/types/pay';

interface DailyResult {
  productivity: number | null;
  threshold: Threshold | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  dayOffWorkPay: number;
  total: number;
}

interface SettlementPeriod {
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
  totalManagerialHours: number;
  totalNightHours: number;
  totalOvertimeDayHours: number;
  totalOvertimeNightHours: number;
  customBonusesTotal: number;
  productivity: number | null;
  threshold: Threshold | null;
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
  currentThreshold: Threshold | null;
  nextThreshold: Threshold | null;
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
  managerialHours: number;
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
  managerialHours: number;
}

export interface CreateSummaryEntryDto {
  totalValue: number;
  hoursWorked: number;
  managerialHours: number;
  nightHours: number;
}

export interface CreateSummaryEntryResult {
  id: string;
  date: string;
}
