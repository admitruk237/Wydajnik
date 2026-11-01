import { z } from 'zod';
import type { useTranslations } from 'next-intl';
import { requiredNumber, optionalNumber } from '@/shared/lib/validation';

type Translator = ReturnType<typeof useTranslations>;

export const MAX_THRESHOLDS = 12;

export function createThresholdSchema(tv: Translator) {
  return z
    .object({
      minValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      maxValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      rate: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
    })
    .refine((d) => (d.maxValue as number) > (d.minValue as number), {
      message: tv('minLessThanMax'),
      path: ['maxValue'],
    });
}

export type ThresholdSchema = ReturnType<typeof createThresholdSchema>;
export type ThresholdFormInput = z.input<ThresholdSchema>;
export type ThresholdFormOutput = z.output<ThresholdSchema>;

const MAX_PERCENT = 100;

type OptionalAmountField =
  | 'nightBonusRate'
  | 'housingBonusAmount'
  | 'vacationHourlyRate'
  | 'sickLeavePercent';

function requireNonNegative(
  ctx: z.RefinementCtx,
  tv: Translator,
  value: unknown,
  path: OptionalAmountField
) {
  if (value === undefined || value === null) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: tv('required'), path: [path] });
  } else if ((value as number) < 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: tv('nonNegative'), path: [path] });
  }
}

export function createSettingsSchema(tv: Translator) {
  return z
    .object({
      productivityMeasure: z.enum(['points', 'packages']),
      paymentType: z.enum(['per_hour', 'per_package']),
      nightBonusEnabled: z.boolean(),
      nightBonusRate: optionalNumber({ number: tv('number') }),
      housingBonusEnabled: z.boolean(),
      housingBonusAmount: optionalNumber({ number: tv('number') }),
      agencyPaysVacation: z.boolean().optional(),
      vacationHourlyRate: optionalNumber({ number: tv('number') }),
      agencyPaysSickLeave: z.boolean().optional(),
      sickLeavePercent: optionalNumber({ number: tv('number') }),
      thresholds: z.array(createThresholdSchema(tv)).min(1),
    })
    .superRefine((data, ctx) => {
      if (data.nightBonusEnabled) requireNonNegative(ctx, tv, data.nightBonusRate, 'nightBonusRate');
      if (data.housingBonusEnabled) {
        requireNonNegative(ctx, tv, data.housingBonusAmount, 'housingBonusAmount');
      }
      if (data.agencyPaysVacation) {
        requireNonNegative(ctx, tv, data.vacationHourlyRate, 'vacationHourlyRate');
      }
      if (data.agencyPaysSickLeave) {
        requireNonNegative(ctx, tv, data.sickLeavePercent, 'sickLeavePercent');
        if ((data.sickLeavePercent as number) > MAX_PERCENT) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: tv('maxPercent'),
            path: ['sickLeavePercent'],
          });
        }
      }
    });
}

export type SettingsSchema = ReturnType<typeof createSettingsSchema>;
export type SettingsFormInput = z.input<SettingsSchema>;
export type SettingsFormOutput = z.output<SettingsSchema>;

export function createContractSchema(tv: Translator) {
  return z.object({
    monthlySalary: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
      z.number().min(0.01, tv('positive')),
    ),
    minimumWage: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
      z.number().min(0.01, tv('positive')),
    ),
    isUnder26: z.boolean(),
    ppkEnabled: z.boolean(),
    elevatedTaxCosts: z.boolean(),
    settlementPeriodMonths: z.number().optional(),
    akordThresholds: z.array(createThresholdSchema(tv)).min(1),
  });
}

export type ContractSchema = ReturnType<typeof createContractSchema>;
export type ContractFormInput = z.input<ContractSchema>;
export type ContractFormOutput = z.output<ContractSchema>;

interface ThresholdRowInput {
  minValue?: unknown;
  maxValue?: unknown;
  rate?: unknown;
}

interface NextThresholdRow {
  minValue: string;
  maxValue: string;
  rate: string;
}

// Computes the next row for a threshold field array from the last existing
// row — same min/max step (+10) for both plain and akord thresholds; the
// rate is left to the caller since akord rows always start at 0 while plain
// thresholds increment the previous rate.
export function computeNextThresholdRow(
  current: ThresholdRowInput[],
  nextRate: (lastRate: number | null) => number,
): NextThresholdRow {
  const last = current[current.length - 1];
  const lastMax = last?.maxValue !== undefined ? Number(last.maxValue) : 0;
  const lastRate = last?.rate !== undefined ? Number(last.rate) : null;
  return {
    minValue: String(lastMax + 0.01),
    maxValue: String(lastMax + 10),
    rate: String(nextRate(lastRate)),
  };
}
