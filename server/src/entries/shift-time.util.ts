import { BadRequestException } from '@nestjs/common';

export interface ShiftResult {
  hoursWorked: number;
  nightHours: number;
}

const NIGHT_START_MIN = 22 * 60; // 22:00
const NIGHT_END_MIN = 30 * 60; // 06:00 next day, on the same timeline

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function nightOverlapMinutes(startMin: number, shiftEndMin: number): number {
  let total = 0;
  // Offsets -1/0/1 cover every night window a shift could possibly touch: computeShift
  // guarantees a duration strictly under 24h (equal-time guard + modulo-24h formula),
  // so the shift interval can never reach a fourth window instance.
  for (const dayOffset of [-1, 0, 1]) {
    const windowStart = NIGHT_START_MIN + dayOffset * 24 * 60;
    const windowEnd = NIGHT_END_MIN + dayOffset * 24 * 60;
    const overlapStart = Math.max(startMin, windowStart);
    const overlapEnd = Math.min(shiftEndMin, windowEnd);
    total += Math.max(0, overlapEnd - overlapStart);
  }
  return total;
}

export function computeShift(startTime: string, endTime: string): ShiftResult {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);

  if (startMin === endMin) {
    throw new BadRequestException(
      'Start and end time of a shift cannot be equal',
    );
  }

  const durationMin =
    endMin > startMin ? endMin - startMin : endMin - startMin + 24 * 60;
  const shiftEndMin = startMin + durationMin;

  const nightMin = nightOverlapMinutes(startMin, shiftEndMin);

  return {
    hoursWorked: durationMin / 60,
    nightHours: nightMin / 60,
  };
}
