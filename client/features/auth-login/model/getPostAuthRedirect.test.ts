import { describe, it, expect } from 'vitest';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import type { CurrentUser } from '@/entities/user';

function makeUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: 'u1',
    email: 'a@b.com',
    displayName: 'A',
    provider: 'local',
    onboardingCompleted: true,
    hasEntries: false,
    ...overrides,
  };
}

describe('getPostAuthRedirect', () => {
  it('routes to /dashboard when onboarding is completed', () => {
    expect(getPostAuthRedirect(makeUser({ onboardingCompleted: true }))).toBe(
      '/dashboard',
    );
  });

  it('routes to /onboarding when onboarding is not completed', () => {
    expect(
      getPostAuthRedirect(makeUser({ onboardingCompleted: false })),
    ).toBe('/onboarding');
  });
});
