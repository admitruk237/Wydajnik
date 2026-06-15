import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { Profile, Strategy } from 'passport-facebook';
import { AuthService } from '../auth.service';

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor(
    config: ConfigService,
    private readonly auth: AuthService,
  ) {
    super({
      clientID: config.get<string>('FACEBOOK_CLIENT_ID') ?? '',
      clientSecret: config.get<string>('FACEBOOK_CLIENT_SECRET') ?? '',
      callbackURL: config.get<string>('FACEBOOK_CALLBACK_URL') ?? '',
      profileFields: ['id', 'emails', 'name', 'displayName'],
      scope: ['email'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: (err: unknown, user?: unknown) => void,
  ): Promise<void> {
    const email = profile.emails?.[0]?.value ?? `${profile.id}@facebook.local`;
    const user = await this.auth.validateOAuthUser({
      email,
      displayName: profile.displayName ?? '',
      provider: 'facebook',
      facebookId: profile.id,
    });
    done(null, { userId: user.id, email: user.email });
  }
}
