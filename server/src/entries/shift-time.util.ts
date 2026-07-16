import { BadRequestException } from '@nestjs/common';

export interface ShiftResult {
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
}

const NIGHT_START_MIN = 22 * 60; // 22:00
const NIGHT_END_MIN = 30 * 60; // 06:00 next day, on the same timeline
const REGULAR_SHIFT_MIN = 8 * 60; // overtime starts after 8h

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function overlapMinutes(
  startMin: number,
  endMin: number,
  windowStart: number,
  windowEnd: number,
): number {
  // Offsets -1/0/1 cover every night window an interval bounded by a
  // sub-24h shift could touch (see computeShift's duration guard).
  let total = 0;
  for (const dayOffset of [-1, 0, 1]) {
    const ws = windowStart + dayOffset * 24 * 60;
    const we = windowEnd + dayOffset * 24 * 60;
    const overlapStart = Math.max(startMin, ws);
    const overlapEnd = Math.min(endMin, we);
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

  const nightMin = overlapMinutes(
    startMin,
    shiftEndMin,
    NIGHT_START_MIN,
    NIGHT_END_MIN,
  );

  const overtimeMin = Math.max(0, durationMin - REGULAR_SHIFT_MIN);
  const overtimeStartMin = shiftEndMin - overtimeMin;
  const overtimeNightMin = overlapMinutes(
    overtimeStartMin,
    shiftEndMin,
    NIGHT_START_MIN,
    NIGHT_END_MIN,
  );
  const overtimeDayMin = overtimeMin - overtimeNightMin;

  return {
    hoursWorked: durationMin / 60,
    nightHours: nightMin / 60,
    overtimeDayHours: overtimeDayMin / 60,
    overtimeNightHours: overtimeNightMin / 60,
  };
}
