import type { EmploymentType } from '@/entities/settings';

export type OnboardingPath = 'quick' | 'detailed';

export type OnboardingStage =
  | 'employmentType'
  | 'zlecenieDefaults'
  | 'umowaSalary'
  | 'measure'
  | 'payment'
  | 'nightBonus'
  | 'housingBonus'
  | 'thresholds';

const DETAILED_STAGES: OnboardingStage[] = [
  'measure',
  'payment',
  'nightBonus',
  'housingBonus',
  'thresholds',
];

export const FIRST_DETAILED_STEP = 2;
export const QUICK_TOTAL_STEPS = 2;
export const DETAILED_TOTAL_STEPS = FIRST_DETAILED_STEP + DETAILED_STAGES.length - 1;

export function resolveStage(
  employmentType: EmploymentType,
  path: OnboardingPath,
  step: number,
): OnboardingStage {
  if (step <= 1) return 'employmentType';
  if (employmentType === 'umowa_o_prace') return 'umowaSalary';
  if (path === 'quick') return 'zlecenieDefaults';
  return DETAILED_STAGES[step - FIRST_DETAILED_STEP] ?? 'thresholds';
}

export function resolveTotalSteps(employmentType: EmploymentType, path: OnboardingPath): number {
  if (employmentType === 'zlecenie' && path === 'detailed') return DETAILED_TOTAL_STEPS;
  return QUICK_TOTAL_STEPS;
}
