const ONE_MINUTE_MS = 60_000;

export const GLOBAL_THROTTLE = { ttl: ONE_MINUTE_MS, limit: 120 };
export const AUTH_ATTEMPT_THROTTLE = { default: { ttl: ONE_MINUTE_MS, limit: 5 } };
export const EMAIL_SENDING_THROTTLE = { default: { ttl: ONE_MINUTE_MS, limit: 3 } };
