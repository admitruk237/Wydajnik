import type { User } from '../../entities/user.entity';
import type { AuthProvider } from '../../types/users.types';

export class CurrentUserResponse {
  public readonly id!: string;
  public readonly email!: string;
  public readonly displayName!: string;
  public readonly provider!: AuthProvider;
  public readonly onboardingCompleted!: boolean;
  public readonly hasEntries!: boolean;

  public static from(user: User, hasEntries: boolean): CurrentUserResponse {
    const { id, email, displayName, provider, onboardingCompleted } = user;
    return { id, email, displayName, provider, onboardingCompleted, hasEntries };
  }
}
