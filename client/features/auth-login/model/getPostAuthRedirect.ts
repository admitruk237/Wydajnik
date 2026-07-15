import type { CurrentUser } from '@/entities/user';

export function getPostAuthRedirect(
  user: CurrentUser,
): '/dashboard' | '/onboarding' {
  return user.onboardingCompleted ? '/dashboard' : '/onboarding';
}
