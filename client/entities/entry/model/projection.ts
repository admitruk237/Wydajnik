import type { PaymentType, Threshold } from '@/shared/types/pay';

const REALISTIC_MAX_RATE_PER_HOUR = 300;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

interface StayOnThresholdProjection {
  restableHours: number | null;
  restableDays: number | null;
  fullyCovered: boolean;
  minSustainableRate: number | null;
}

export function calculateStayOnThreshold(
  currentThreshold: Threshold | null,
  pointsBuffer: number | null,
  avgDailyHours: number | null,
  remainingWorkingDays: number
): StayOnThresholdProjection {
  if (!currentThreshold || pointsBuffer === null || currentThreshold.minValue <= 0) {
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
    restableDays = round2(Math.min(restableHours / avgDailyHours, remainingWorkingDays));
    minSustainableRate = round2(
      Math.max(0, currentThreshold.minValue - pointsBuffer / remainingWorkHours)
    );
  }

  return {
    restableHours: round2(restableHours),
    restableDays,
    fullyCovered,
    minSustainableRate,
  };
}

interface PushToNextInput {
  currentThreshold: Threshold | null;
  nextThreshold: Threshold | null;
  pointsToNext: number | null;
  avgDailyHours: number | null;
  remainingWorkingDays: number;
  paymentType: PaymentType;
  totalHours: number;
  totalValue: number;
}

interface PushToNextProjection {
  achievable: boolean;
  totalPointsNeeded: number | null;
  requiredRatePerHour: number | null;
  thresholdBonus: number | null;
}

export function calculatePushToNext(input: PushToNextInput): PushToNextProjection {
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
  const requiredRatePerHour = nextThreshold.minValue + pointsToNext / remainingWorkHours;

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
      projectedAtCurrentRate !== null ? round2(projectedAtNextRate - projectedAtCurrentRate) : null,
  };
}
