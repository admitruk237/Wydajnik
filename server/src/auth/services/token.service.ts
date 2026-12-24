import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash } from 'crypto';
import { jwtConfig, type JwtConfig } from '../../common/config/jwt.config';
import { isSameSecret } from '../../common/utils/safe-equal.util';
import { UsersService } from '../../users/services/users.service';
import type { JwtPayload, TokenOwner, TokenPair } from '../types/auth.types';

const REFRESH_TOKEN_HASH_ALGORITHM = 'sha256';

@Injectable()
export class TokenService {
  private readonly jwtConfig: JwtConfig;

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.jwtConfig = jwtConfig(config);
  }

  public async issueFor(user: TokenOwner): Promise<TokenPair> {
    const tokens = await this.signTokens(user);
    await this.users.setRefreshTokenHash(user.id, this.hashRefreshToken(tokens.refreshToken));
    return tokens;
  }

  public async revokeFor(userId: string): Promise<void> {
    await this.users.setRefreshTokenHash(userId, null);
  }

  public isIssuedRefreshToken(storedHash: string, refreshToken: string): boolean {
    return isSameSecret(storedHash, this.hashRefreshToken(refreshToken), 'hex');
  }

  private async signTokens(user: TokenOwner): Promise<TokenPair> {
    const payload: JwtPayload = { sub: user.id, email: user.email };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.jwtConfig.accessSecret,
      expiresIn: this.jwtConfig.accessTtl,
    });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: this.jwtConfig.refreshSecret,
      expiresIn: this.jwtConfig.refreshTtl,
    });
    return { accessToken, refreshToken };
  }

  private hashRefreshToken(refreshToken: string): string {
    return createHash(REFRESH_TOKEN_HASH_ALGORITHM).update(refreshToken).digest('hex');
  }
}
