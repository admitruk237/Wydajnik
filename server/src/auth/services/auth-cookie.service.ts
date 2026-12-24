import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { cookieConfig, type AuthCookieConfig } from '../../common/config/cookie.config';
import type { TokenPair } from '../types/auth.types';

@Injectable()
export class AuthCookieService {
  private readonly cookies: AuthCookieConfig;

  constructor(config: ConfigService) {
    this.cookies = cookieConfig(config);
  }

  public set(res: Response, { accessToken, refreshToken }: TokenPair): void {
    const { access, refresh } = this.cookies;
    res.cookie(access.name, accessToken, access);
    res.cookie(refresh.name, refreshToken, refresh);
  }

  public clear(res: Response): void {
    const { access, refresh } = this.cookies;
    for (const { name, maxAge: _maxAge, ...options } of [access, refresh]) {
      res.clearCookie(name, options);
    }
  }
}
