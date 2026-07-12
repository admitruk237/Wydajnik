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

  const overlapStart = Math.max(startMin, NIGHT_START_MIN);
  const overlapEnd = Math.min(shiftEndMin, NIGHT_END_MIN);
  const nightMin = Math.max(0, overlapEnd - overlapStart);

  return {
    hoursWorked: durationMin / 60,
    nightHours: nightMin / 60,
  };
}
