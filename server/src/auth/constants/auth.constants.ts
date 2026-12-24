export const PASSWORD_HASH_ROUNDS = 10;
export const MIN_PASSWORD_LENGTH = 8;

export const RESET_TOKEN_BYTES = 32;
export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

export const CLIENT_AUTH_CALLBACK_PATH = '/auth/callback';
export const CLIENT_RESET_PASSWORD_PATH = '/reset-password';
export const GOOGLE_AUTH_ERROR_QUERY = 'error=google';

export const AUTH_ERRORS = {
  EMAIL_TAKEN: 'Email already registered',
  INVALID_CREDENTIALS: 'Invalid credentials',
  EMAIL_NOT_VERIFIED: 'Email is not verified by the provider',
  ACCESS_DENIED: 'Access denied',
  RESET_LINK_INVALID: 'Reset link is invalid or has expired',
  RESET_EMAIL_FAILED: 'Failed to send reset email',
};
