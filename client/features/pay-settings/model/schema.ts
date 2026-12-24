import type { Control } from 'react-hook-form';
import { z } from 'zod';
import type { Translator } from '@/shared/i18n/translator';
import {
  nonNegativeNumberField,
  optionalNumberField,
  positiveNumberField,
} from '@/shared/lib/validation';

const MAX_PERCENT = 100;

function createThresholdSchema(tv: Translator) {
  return z
    .object({
      minValue: nonNegativeNumberField(tv),
      maxValue: nonNegativeNumberField(tv),
      rate: nonNegativeNumberField(tv),
    })
    .refine((threshold) => threshold.maxValue > threshold.minValue, {
      message: tv('minLessThanMax'),
      path: ['maxValue'],
    });
}

type ThresholdSchema = ReturnType<typeof createThresholdSchema>;
export type ThresholdFormInput = z.input<ThresholdSchema>;
export type ThresholdFormOutput = z.output<ThresholdSchema>;

const AMOUNT_TOGGLES = [
  { toggle: 'nightBonusEnabled', amount: 'nightBonusRate' },
  { toggle: 'housingBonusEnabled', amount: 'housingBonusAmount' },
  { toggle: 'agencyPaysVacation', amount: 'vacationHourlyRate' },
  { toggle: 'agencyPaysSickLeave', amount: 'sickLeavePercent' },
] as const;

export function createSettingsSchema(tv: Translator) {
  return z
    .object({
      productivityMeasure: z.enum(['points', 'packages']),
      paymentType: z.enum(['per_hour', 'per_package']),
      nightBonusEnabled: z.boolean(),
      nightBonusRate: optionalNumberField(tv),
      housingBonusEnabled: z.boolean(),
      housingBonusAmount: optionalNumberField(tv),
      agencyPaysVacation: z.boolean(),
      vacationHourlyRate: optionalNumberField(tv),
      agencyPaysSickLeave: z.boolean(),
      sickLeavePercent: optionalNumberField(tv),
      thresholds: z.array(createThresholdSchema(tv)).min(1),
    })
    .superRefine((settings, ctx) => {
      for (const { toggle, amount } of AMOUNT_TOGGLES) {
        if (!settings[toggle]) continue;
        const value = settings[amount];
        if (value === undefined) {
          ctx.addIssue({ code: 'custom', message: tv('required'), path: [amount] });
        } else if (value < 0) {
          ctx.addIssue({ code: 'custom', message: tv('nonNegative'), path: [amount] });
        }
      }
      if (settings.agencyPaysSickLeave && (settings.sickLeavePercent ?? 0) > MAX_PERCENT) {
        ctx.addIssue({ code: 'custom', message: tv('maxPercent'), path: ['sickLeavePercent'] });
      }
    });
}

type SettingsSchema = ReturnType<typeof createSettingsSchema>;
export type SettingsFormInput = z.input<SettingsSchema>;
export type SettingsFormOutput = z.output<SettingsSchema>;
export type SettingsFormControl = Control<SettingsFormInput, unknown, SettingsFormOutput>;

export function createContractSchema(tv: Translator) {
  return z.object({
    monthlySalary: positiveNumberField(tv),
    minimumWage: positiveNumberField(tv),
    isUnder26: z.boolean(),
    ppkEnabled: z.boolean(),
    elevatedTaxCosts: z.boolean(),
    akordThresholds: z.array(createThresholdSchema(tv)).min(1),
  });
}

type ContractSchema = ReturnType<typeof createContractSchema>;
export type ContractFormInput = z.input<ContractSchema>;
export type ContractFormOutput = z.output<ContractSchema>;
export type ContractFormControl = Control<ContractFormInput, unknown, ContractFormOutput>;
