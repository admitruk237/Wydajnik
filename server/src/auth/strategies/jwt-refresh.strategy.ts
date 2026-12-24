import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { jwtConfig } from '../../common/config/jwt.config';
import { REFRESH_TOKEN_COOKIE } from '../../common/constants/auth-cookies.constants';
import type { JwtPayload, RefreshJwtUser } from '../types/auth.types';
import { readCookie } from '../utils/read-cookie.util';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: (req: Request) => readCookie(req, REFRESH_TOKEN_COOKIE),
      ignoreExpiration: false,
      secretOrKey: jwtConfig(config).refreshSecret,
      passReqToCallback: true,
    });
  }

  public validate(req: Request, { sub, email }: JwtPayload): RefreshJwtUser {
    return { userId: sub, email, refreshToken: readCookie(req, REFRESH_TOKEN_COOKIE) ?? '' };
  }
}
