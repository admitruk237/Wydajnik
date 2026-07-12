import { BadRequestException } from '@nestjs/common';
import { computeShift } from './shift-time.util';

describe('computeShift', () => {
  it('splits an overnight shift crossing midnight (16:00 -> 03:00)', () => {
    const r = computeShift('16:00', '03:00');
    expect(r.hoursWorked).toBe(11);
    expect(r.nightHours).toBe(5);
  });

  it('counts a shift fully inside the night window as all-night', () => {
    const r = computeShift('23:00', '05:00');
    expect(r.hoursWorked).toBe(6);
    expect(r.nightHours).toBe(6);
  });

  it('returns zero night hours for a shift entirely during the day', () => {
    const r = computeShift('08:00', '16:00');
    expect(r.hoursWorked).toBe(8);
    expect(r.nightHours).toBe(0);
  });

  it('caps night hours at the full 8-hour window for a long shift', () => {
    const r = computeShift('18:00', '09:00');
    expect(r.hoursWorked).toBe(15);
    expect(r.nightHours).toBe(8);
  });

  it('treats 22:00 -> 06:00 as exactly one full night shift', () => {
    const r = computeShift('22:00', '06:00');
    expect(r.hoursWorked).toBe(8);
    expect(r.nightHours).toBe(8);
  });

  it('throws when start and end time are equal', () => {
    expect(() => computeShift('08:00', '08:00')).toThrow(BadRequestException);
  });

  it('counts night hours correctly for a shift starting after midnight, entirely inside the window (01:00 -> 04:00)', () => {
    const r = computeShift('01:00', '04:00');
    expect(r.hoursWorked).toBe(3);
    expect(r.nightHours).toBe(3);
  });

  it('counts night hours correctly for a shift starting after midnight and ending after the window (03:00 -> 07:00)', () => {
    const r = computeShift('03:00', '07:00');
    expect(r.hoursWorked).toBe(4);
    expect(r.nightHours).toBe(3);
  });

  it('counts night hours correctly for a shift fully inside the post-midnight window (02:00 -> 06:00)', () => {
    const r = computeShift('02:00', '06:00');
    expect(r.hoursWorked).toBe(4);
    expect(r.nightHours).toBe(4);
  });
});
