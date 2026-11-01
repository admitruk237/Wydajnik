import type { UserSettings } from '@/entities/settings';

interface RatedThreshold {
  rate: number;
}

export function isAkordThresholdsMissing(
  employmentType: UserSettings['employmentType'],
  configuredThresholds: RatedThreshold[] | undefined
): boolean {
  if (employmentType !== 'umowa_o_prace' || configuredThresholds === undefined) return false;
  return configuredThresholds.every((threshold) => threshold.rate === 0);
}
