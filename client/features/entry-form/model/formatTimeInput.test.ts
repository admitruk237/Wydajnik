import { describe, it, expect } from 'vitest';
import { formatTimeInput } from './formatTimeInput';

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
