import { describe, it, expect } from 'vitest';
import { debugDetail, isNetworkError } from './authRequestError';

const serverError = {
  isAxiosError: true,
  response: { status: 401, data: { message: 'Invalid credentials' } },
};

const networkError = {
  isAxiosError: true,
  message: 'Network Error',
  request: {},
};

const setupError = {
  isAxiosError: true,
  message: 'bad config',
};

describe('debugDetail', () => {
  it('formats a server response error', () => {
    expect(debugDetail(serverError)).toBe('HTTP 401: {"message":"Invalid credentials"}');
  });

  it('formats a network error with no response', () => {
    expect(debugDetail(networkError)).toBe('no response (network/CORS): Network Error');
  });

  it('formats a request setup error', () => {
    expect(debugDetail(setupError)).toBe('request setup error: bad config');
  });

  it('falls back to the Error message for a plain Error', () => {
    expect(debugDetail(new Error('boom'))).toBe('boom');
  });

  it('stringifies anything else', () => {
    expect(debugDetail('oops')).toBe('oops');
  });
});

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
