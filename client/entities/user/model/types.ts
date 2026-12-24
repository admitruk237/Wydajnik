export type AuthProvider = 'local' | 'google';

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  provider: AuthProvider;
  onboardingCompleted: boolean;
  hasEntries: boolean;
}
