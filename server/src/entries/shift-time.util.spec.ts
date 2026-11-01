import { BadRequestException } from '@nestjs/common';
import { computeShift, computeShiftAgainstPlan } from './shift-time.util';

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

  it('reports zero overtime for an exactly-8-hour day shift', () => {
    const r = computeShift('08:00', '16:00');
    expect(r.overtimeDayHours).toBe(0);
    expect(r.overtimeNightHours).toBe(0);
  });

  it('splits a 10-hour day shift into 8 normal + 2 day overtime hours', () => {
    const r = computeShift('08:00', '18:00');
    expect(r.overtimeDayHours).toBe(2);
    expect(r.overtimeNightHours).toBe(0);
  });

  it('counts overtime hours that fall in the night window as night overtime', () => {
    // 14:00 -> 00:00 = 10h. First 8h (14:00-22:00) are normal, last 2h
    // (22:00-00:00) are overtime and entirely inside the night window.
    const r = computeShift('14:00', '00:00');
    expect(r.hoursWorked).toBe(10);
    expect(r.overtimeDayHours).toBe(0);
    expect(r.overtimeNightHours).toBe(2);
  });

  it('splits overtime across the day/night boundary', () => {
    // 13:00 -> 00:00 = 11h. First 8h (13:00-21:00) normal. Remaining 3h
    // overtime (21:00-00:00): 21:00-22:00 is day overtime (1h),
    // 22:00-00:00 is night overtime (2h).
    const r = computeShift('13:00', '00:00');
    expect(r.hoursWorked).toBe(11);
    expect(r.overtimeDayHours).toBe(1);
    expect(r.overtimeNightHours).toBe(2);
  });
});

describe('computeShiftAgainstPlan', () => {
  it('counts a late finish after a midnight-crossing plan as night overtime (18:00-02:00 planned, 18:00-04:00 actual)', () => {
    const r = computeShiftAgainstPlan('18:00', '04:00', '18:00', '02:00');
    expect(r.hoursWorked).toBe(10);
    expect(r.overtimeDayHours).toBe(0);
    expect(r.overtimeNightHours).toBe(2);
  });

  it('counts an early start before a night plan as day overtime (22:00-06:00 planned, 21:00-06:00 actual)', () => {
    const r = computeShiftAgainstPlan('21:00', '06:00', '22:00', '06:00');
    expect(r.overtimeDayHours).toBe(1);
    expect(r.overtimeNightHours).toBe(0);
  });

  it('splits overtime on both sides of a day plan (06:00-14:00 planned, 05:30-15:00 actual)', () => {
    const r = computeShiftAgainstPlan('05:30', '15:00', '06:00', '14:00');
    expect(r.overtimeNightHours).toBe(0.5);
    expect(r.overtimeDayHours).toBe(1);
  });

  it('reports no overtime when the actual shift equals the plan', () => {
    const r = computeShiftAgainstPlan('08:00', '16:00', '08:00', '16:00');
    expect(r.overtimeDayHours).toBe(0);
    expect(r.overtimeNightHours).toBe(0);
  });

  it('reports no overtime when the actual shift is inside the plan', () => {
    const r = computeShiftAgainstPlan('09:00', '15:00', '08:00', '16:00');
    expect(r.overtimeDayHours + r.overtimeNightHours).toBe(0);
  });

  it('treats the whole shift as overtime when it does not touch the plan', () => {
    const r = computeShiftAgainstPlan('08:00', '12:00', '14:00', '22:00');
    expect(r.overtimeDayHours).toBe(4);
    expect(r.overtimeNightHours).toBe(0);
  });

  it('aligns a plan that starts after midnight onto an actual shift starting the evening before', () => {
    const r = computeShiftAgainstPlan('23:00', '07:00', '00:00', '06:00');
    expect(r.overtimeNightHours).toBe(1);
    expect(r.overtimeDayHours).toBe(1);
  });

  it('keeps hoursWorked and nightHours identical to computeShift', () => {
    const planned = computeShiftAgainstPlan('16:00', '03:00', '16:00', '00:00');
    const plain = computeShift('16:00', '03:00');
    expect(planned.hoursWorked).toBe(plain.hoursWorked);
    expect(planned.nightHours).toBe(plain.nightHours);
  });

  it('throws when the actual start and end are equal', () => {
    expect(() => computeShiftAgainstPlan('08:00', '08:00', '08:00', '16:00')).toThrow(
      BadRequestException,
    );
  });
});
