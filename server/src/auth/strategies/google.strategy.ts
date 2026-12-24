import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { Profile, Strategy, VerifyCallback } from 'passport-google-oauth20';
import { AuthService } from '../services/auth.service';
import { OAuthStateCookieStore } from './oauth-state-cookie.store';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    config: ConfigService,
    private readonly auth: AuthService,
  ) {
    super({
      clientID: config.get<string>('GOOGLE_CLIENT_ID') ?? '',
      clientSecret: config.get<string>('GOOGLE_CLIENT_SECRET') ?? '',
      callbackURL: config.get<string>('GOOGLE_CALLBACK_URL') ?? '',
      scope: ['email', 'profile'],
      store: new OAuthStateCookieStore(config.get<string>('NODE_ENV') === 'production'),
    });
  }

  public async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<void> {
    const primaryEmail = profile.emails?.[0];
    const user = await this.auth.validateOAuthUser({
      email: primaryEmail?.value ?? '',
      displayName: profile.displayName ?? '',
      provider: 'google',
      googleId: profile.id,
      emailVerified: primaryEmail?.verified === true || profile._json.email_verified === true,
    });
    done(null, { id: user.id, email: user.email });
  }
}
