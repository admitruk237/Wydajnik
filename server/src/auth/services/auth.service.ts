import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import type { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/services/users.service';
import { AUTH_ERRORS, PASSWORD_HASH_ROUNDS } from '../constants/auth.constants';
import type { LoginBody, RegisterBody } from '../dto';
import type { OAuthProfile, TokenPair } from '../types/auth.types';
import { TokenService } from './token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
  ) {}

  public async register({ email, password, displayName }: RegisterBody): Promise<TokenPair> {
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictException(AUTH_ERRORS.EMAIL_TAKEN);
    const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
    const user = await this.users.createWithDefaults({ email, displayName, provider: 'local', passwordHash });
    return this.tokens.issueFor(user);
  }

  public async login({ email, password }: LoginBody): Promise<TokenPair> {
    const user = await this.users.findByEmail(email);
    if (!user?.passwordHash) throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
    return this.tokens.issueFor(user);
  }

  public async validateOAuthUser(profile: OAuthProfile): Promise<User> {
    const { email, displayName, provider, googleId, emailVerified } = profile;
    if (!emailVerified || !email) throw new UnauthorizedException(AUTH_ERRORS.EMAIL_NOT_VERIFIED);
    const existing = await this.users.findByEmail(email);
    if (!existing) return this.users.createWithDefaults({ email, displayName, provider, googleId });
    if (existing.googleId === googleId) return existing;
    return this.users.linkGoogleAccount(existing.id, googleId);
  }

  public async refresh(userId: string, refreshToken: string): Promise<TokenPair> {
    const user = await this.users.findById(userId);
    if (!user?.refreshTokenHash || !this.tokens.isIssuedRefreshToken(user.refreshTokenHash, refreshToken)) {
      throw new UnauthorizedException(AUTH_ERRORS.ACCESS_DENIED);
    }
    return this.tokens.issueFor(user);
  }
}
