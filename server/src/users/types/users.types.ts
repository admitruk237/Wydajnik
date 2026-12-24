export type AuthProvider = 'local' | 'google';

export interface NewUser {
  email: string;
  displayName?: string;
  provider: AuthProvider;
  passwordHash?: string;
  googleId?: string;
}
