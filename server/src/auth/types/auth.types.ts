import type { JwtUser } from '../../common/decorators/current-user.decorator';
import type { AuthProvider } from '../../users/types/users.types';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
}

export interface TokenOwner {
  id: string;
  email: string;
}

export interface RefreshJwtUser extends JwtUser {
  refreshToken: string;
}

export interface OAuthProfile {
  email: string;
  displayName: string;
  provider: AuthProvider;
  googleId: string;
  emailVerified: boolean;
}
