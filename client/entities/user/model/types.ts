export type AuthProvider = 'local' | 'google' | 'facebook';

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  provider: AuthProvider;
  onboardingCompleted: boolean;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
