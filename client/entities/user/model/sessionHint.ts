import {
  SESSION_HINT,
  SESSION_HINT_COOKIE,
  SESSION_HINT_MAX_AGE_SECONDS,
} from '@/shared/config/sessionHint';
import type { CurrentUser } from './types';

function writeCookie(value: string, maxAgeSeconds: number): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${SESSION_HINT_COOKIE}=${value}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secure}`;
}

export function rememberSession(user: CurrentUser | null): void {
  if (typeof document === 'undefined') return;
  if (!user) {
    writeCookie('', 0);
    return;
  }
  const hint = user.onboardingCompleted ? SESSION_HINT.ONBOARDED : SESSION_HINT.ONBOARDING;
  writeCookie(hint, SESSION_HINT_MAX_AGE_SECONDS);
}
