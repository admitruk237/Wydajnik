import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { jwtConfig } from '../../common/config/jwt.config';
import { ACCESS_TOKEN_COOKIE } from '../../common/constants/auth-cookies.constants';
import type { JwtUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../types/auth.types';
import { readCookie } from '../utils/read-cookie.util';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: (req: Request) => readCookie(req, ACCESS_TOKEN_COOKIE),
      ignoreExpiration: false,
      secretOrKey: jwtConfig(config).accessSecret,
    });
  }

  public validate({ sub, email }: JwtPayload): JwtUser {
    return { userId: sub, email };
  }
}
