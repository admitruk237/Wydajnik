import { describe, it, expect } from 'vitest';
import { completeTimeInput, formatTimeInput } from './formatTimeInput';

describe('formatTimeInput', () => {
  it('passes through digits when there are 2 or fewer', () => {
    expect(formatTimeInput('1')).toBe('1');
    expect(formatTimeInput('17')).toBe('17');
  });

  it('inserts a colon after the second digit', () => {
    expect(formatTimeInput('1700')).toBe('17:00');
  });

  it('strips non-digit characters before formatting', () => {
    expect(formatTimeInput('17:0a0')).toBe('17:00');
  });

  it('truncates to 4 digits', () => {
    expect(formatTimeInput('170099')).toBe('17:00');
  });

  it('returns an empty string for empty input', () => {
    expect(formatTimeInput('')).toBe('');
  });
});

describe('completeTimeInput', () => {
  it('turns a bare hour into a full time', () => {
    expect(completeTimeInput('19')).toBe('19:00');
    expect(completeTimeInput('5')).toBe('05:00');
  });

  it('reads three digits as an hour with minutes', () => {
    expect(completeTimeInput('500')).toBe('05:00');
    expect(completeTimeInput('930')).toBe('09:30');
  });

  it('keeps complete times as they are', () => {
    expect(completeTimeInput('19:30')).toBe('19:30');
    expect(completeTimeInput('0500')).toBe('05:00');
  });

  it('leaves empty and impossible hours for validation to reject', () => {
    expect(completeTimeInput('')).toBe('');
    expect(completeTimeInput('25')).toBe('25');
  });
});
