import { describe, it, expect } from 'vitest';
import { isNetworkError } from './authRequestError';

const serverError = {
  isAxiosError: true,
  response: { status: 401, data: { message: 'Invalid credentials' } },
};

const networkError = {
  isAxiosError: true,
  message: 'Network Error',
  request: {},
};

describe('isNetworkError', () => {
  it('returns true for an axios error with no response', () => {
    expect(isNetworkError(networkError)).toBe(true);
  });

  it('returns false for an axios error with a response', () => {
    expect(isNetworkError(serverError)).toBe(false);
  });

  it('returns false for a non-axios error', () => {
    expect(isNetworkError(new Error('boom'))).toBe(false);
  });
});
