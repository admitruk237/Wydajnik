export const REALISTIC_MAX_RATE_PER_HOUR = 300;

export interface ThresholdSummary {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export interface StayOnThresholdProjection {
  restableHours: number | null;
  restableDays: number | null;
  /** true when restableHours alone covers all remaining working hours
   *  (the buffer is enough to coast to month end). */
  fullyCovered: boolean;
  minSustainableRate: number | null;
}

export function calculateStayOnThreshold(
  currentThreshold: ThresholdSummary | null,
  pointsBuffer: number | null,
  avgDailyHours: number | null,
  remainingWorkingDays: number,
): StayOnThresholdProjection {
  if (
    !currentThreshold ||
    pointsBuffer === null ||
    currentThreshold.minValue <= 0
  ) {
    return {
      restableHours: null,
      restableDays: null,
      fullyCovered: false,
      minSustainableRate: null,
    };
  }

  const restableHours = pointsBuffer / currentThreshold.minValue;

  let restableDays: number | null = null;
  let fullyCovered = false;
  let minSustainableRate: number | null = null;

  if (avgDailyHours && avgDailyHours > 0 && remainingWorkingDays > 0) {
    const remainingWorkHours = remainingWorkingDays * avgDailyHours;
    fullyCovered = restableHours >= remainingWorkHours;
    restableDays = round2(
      Math.min(restableHours / avgDailyHours, remainingWorkingDays),
    );
    minSustainableRate = round2(
      Math.max(0, currentThreshold.minValue - pointsBuffer / remainingWorkHours),
    );
  }

  return {
    restableHours: round2(restableHours),
    restableDays,
    fullyCovered,
    minSustainableRate,
  };
}

export interface PushToNextInput {
  currentThreshold: ThresholdSummary | null;
  nextThreshold: ThresholdSummary | null;
  pointsToNext: number | null;
  avgDailyHours: number | null;
  remainingWorkingDays: number;
  paymentType: 'per_hour' | 'per_package';
  totalHours: number;
  totalValue: number;
}

export interface PushToNextProjection {
  achievable: boolean;
  totalPointsNeeded: number | null;
  requiredRatePerHour: number | null;
  /** Extra PLN earned by month end purely from closing the next threshold —
   *  projected pay at the next threshold's rate minus projected pay at the
   *  current threshold's rate, for the same projected totals. Not the whole
   *  month's salary. */
  thresholdBonus: number | null;
}

export function calculatePushToNext(
  input: PushToNextInput,
): PushToNextProjection {
  const {
    currentThreshold,
    nextThreshold,
    pointsToNext,
    avgDailyHours,
    remainingWorkingDays,
    paymentType,
    totalHours,
    totalValue,
  } = input;

  const notAchievable: PushToNextProjection = {
    achievable: false,
    totalPointsNeeded: null,
    requiredRatePerHour: null,
    thresholdBonus: null,
  };

  if (
    !nextThreshold ||
    pointsToNext === null ||
    !avgDailyHours ||
    avgDailyHours <= 0 ||
    remainingWorkingDays <= 0
  ) {
    return notAchievable;
  }

  const remainingWorkHours = remainingWorkingDays * avgDailyHours;
  const requiredRatePerHour =
    nextThreshold.minValue + pointsToNext / remainingWorkHours;

  if (requiredRatePerHour > REALISTIC_MAX_RATE_PER_HOUR) {
    return notAchievable;
  }

  const totalPointsNeeded = requiredRatePerHour * remainingWorkHours;
  const projectedAtNextRate =
    paymentType === 'per_hour'
      ? nextThreshold.rate * (totalHours + remainingWorkHours)
      : nextThreshold.rate * (totalValue + totalPointsNeeded);
  const projectedAtCurrentRate = currentThreshold
    ? paymentType === 'per_hour'
      ? currentThreshold.rate * (totalHours + remainingWorkHours)
      : currentThreshold.rate * (totalValue + totalPointsNeeded)
    : null;

  return {
    achievable: true,
    totalPointsNeeded: round2(totalPointsNeeded),
    requiredRatePerHour: round2(requiredRatePerHour),
    thresholdBonus:
      projectedAtCurrentRate !== null
        ? round2(projectedAtNextRate - projectedAtCurrentRate)
        : null,
  };
}
