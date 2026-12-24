import { APP_PAGES, SESSION_HINT, type SessionHint } from '@/shared/config/sessionHint';

const SESSION_ONLY_PAGES: readonly string[] = [
  APP_PAGES.DASHBOARD,
  APP_PAGES.PROFILE,
  APP_PAGES.ONBOARDING,
];

const ONBOARDED_ONLY_PAGES: readonly string[] = [APP_PAGES.DASHBOARD, APP_PAGES.PROFILE];

export function parseSessionHint(value: string | undefined): SessionHint | null {
  return value === SESSION_HINT.ONBOARDED || value === SESSION_HINT.ONBOARDING ? value : null;
}

export function getSessionRedirect(page: string, hint: SessionHint | null): string | null {
  if (!hint) return SESSION_ONLY_PAGES.includes(page) ? APP_PAGES.LANDING : null;

  if (hint === SESSION_HINT.ONBOARDED) {
    const isGuestOrSetupPage = page === APP_PAGES.LANDING || page === APP_PAGES.ONBOARDING;
    return isGuestOrSetupPage ? APP_PAGES.DASHBOARD : null;
  }

  const isOnboardedPage = page === APP_PAGES.LANDING || ONBOARDED_ONLY_PAGES.includes(page);
  return isOnboardedPage ? APP_PAGES.ONBOARDING : null;
}
