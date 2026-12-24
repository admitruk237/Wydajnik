import type {
  CalcSettings,
  ContractCalcSettings,
  ContractDailyInput,
  DailyInput,
  ThresholdDef,
} from '../../calculation/types/calculation.types';
import { getWorkingHoursNorm } from '../../calculation/utils/working-hours-norm.util';
import type { ContractSettings } from '../../contract-settings/entities/contract-settings.entity';
import type { UserSettings } from '../../settings/entities/user-settings.entity';
import type { DerivedEntry } from '../types/entries.types';

function toThresholdDefs(thresholds: ThresholdDef[] | undefined): ThresholdDef[] {
  return (thresholds ?? []).map(({ level, minValue, maxValue, rate }) => ({
    level,
    minValue: Number(minValue),
    maxValue: Number(maxValue),
    rate: Number(rate),
  }));
}

export function toCalcSettings(settings: UserSettings): CalcSettings {
  return {
    paymentType: settings.paymentType,
    nightBonusEnabled: settings.nightBonusEnabled,
    nightBonusRate: Number(settings.nightBonusRate),
    housingBonusEnabled: settings.housingBonusEnabled,
    housingBonusAmount: Number(settings.housingBonusAmount),
    thresholds: toThresholdDefs(settings.thresholds),
  };
}

export function toContractCalcSettings(settings: ContractSettings, month: string): ContractCalcSettings {
  return {
    monthlySalary: Number(settings.monthlySalary),
    minimumWage: Number(settings.minimumWage),
    workingHoursNorm: getWorkingHoursNorm(month),
    akordThresholds: toThresholdDefs(settings.akordThresholds),
  };
}

export function toContractWidgetSettings({ akordThresholds }: ContractCalcSettings): CalcSettings {
  return {
    paymentType: 'per_package',
    nightBonusEnabled: false,
    nightBonusRate: 0,
    housingBonusEnabled: false,
    housingBonusAmount: 0,
    thresholds: akordThresholds,
  };
}

export function toDailyInput({
  entry,
  hoursWorked,
  managerialHours,
  nightHours,
  dayOffHours,
}: DerivedEntry): DailyInput {
  return { totalValue: Number(entry.totalValue), hoursWorked, managerialHours, nightHours, dayOffHours };
}

export function toContractDailyInput(derived: DerivedEntry): ContractDailyInput {
  const { overtimeDayHours, overtimeNightHours } = derived;
  return { ...toDailyInput(derived), overtimeDayHours, overtimeNightHours };
}
