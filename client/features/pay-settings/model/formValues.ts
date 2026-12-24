import type { ContractSettings, UpdateContractSettingsDto } from '@/entities/contract-settings';
import type { UpdateSettingsDto, UserSettings } from '@/entities/settings';
import type {
  ContractFormInput,
  ContractFormOutput,
  SettingsFormInput,
  SettingsFormOutput,
} from './schema';
import { toThresholdRows, toThresholds } from './thresholdRows';

function amountWhen(isEnabled: boolean, amount: number | undefined): number {
  return isEnabled ? (amount ?? 0) : 0;
}

export function toSettingsFormValues(settings: UserSettings): SettingsFormInput {
  return {
    productivityMeasure: settings.productivityMeasure,
    paymentType: settings.paymentType,
    nightBonusEnabled: settings.nightBonusEnabled,
    nightBonusRate: String(settings.nightBonusRate),
    housingBonusEnabled: settings.housingBonusEnabled,
    housingBonusAmount: String(settings.housingBonusAmount),
    agencyPaysVacation: settings.agencyPaysVacation,
    vacationHourlyRate: String(settings.vacationHourlyRate),
    agencyPaysSickLeave: settings.agencyPaysSickLeave,
    sickLeavePercent: String(settings.sickLeavePercent),
    thresholds: toThresholdRows(settings.thresholds),
  };
}

export function toPayTermsDto(form: SettingsFormOutput): UpdateSettingsDto {
  return {
    productivityMeasure: form.productivityMeasure,
    paymentType: form.paymentType,
    nightBonusEnabled: form.nightBonusEnabled,
    nightBonusRate: amountWhen(form.nightBonusEnabled, form.nightBonusRate),
    housingBonusEnabled: form.housingBonusEnabled,
    housingBonusAmount: amountWhen(form.housingBonusEnabled, form.housingBonusAmount),
    thresholds: toThresholds(form.thresholds),
  };
}

export function toAgencyLeaveDto(form: SettingsFormOutput): UpdateSettingsDto {
  return {
    agencyPaysVacation: form.agencyPaysVacation,
    vacationHourlyRate: amountWhen(form.agencyPaysVacation, form.vacationHourlyRate),
    agencyPaysSickLeave: form.agencyPaysSickLeave,
    ...(form.agencyPaysSickLeave && { sickLeavePercent: form.sickLeavePercent ?? 0 }),
  };
}

export function toContractFormValues(settings: ContractSettings): ContractFormInput {
  return {
    monthlySalary: String(settings.monthlySalary),
    minimumWage: String(settings.minimumWage),
    isUnder26: settings.isUnder26,
    ppkEnabled: settings.ppkEnabled,
    elevatedTaxCosts: settings.elevatedTaxCosts,
    akordThresholds: toThresholdRows(settings.akordThresholds),
  };
}

export function toContractSettingsDto(form: ContractFormOutput): UpdateContractSettingsDto {
  const { akordThresholds, ...terms } = form;
  return { ...terms, akordThresholds: toThresholds(akordThresholds) };
}
