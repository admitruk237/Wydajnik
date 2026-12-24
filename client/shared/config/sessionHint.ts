import { SECONDS_PER_DAY } from './time';

export const SESSION_HINT_COOKIE = 'wydajnik_session';

export const SESSION_HINT_MAX_AGE_SECONDS = 30 * SECONDS_PER_DAY;

export const SESSION_HINT = {
  ONBOARDED: 'onboarded',
  ONBOARDING: 'onboarding',
} as const;

export type SessionHint = (typeof SESSION_HINT)[keyof typeof SESSION_HINT];

export const APP_PAGES = {
  LANDING: '/',
  DASHBOARD: '/dashboard',
  PROFILE: '/profile',
  ONBOARDING: '/onboarding',
} as const;
