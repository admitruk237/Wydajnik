import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { UsersService } from '../users/users.service';
import { AuthProvider, User } from '../users/entities/user.entity';
import { MailerService } from '../common/mailer/mailer.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { jwtConfig, type JwtConfig } from '../common/config/jwt.config';
import {
  buildResetPasswordEmailHtml,
  buildResetPasswordEmailText,
} from './reset-password-mail.template';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const REFRESH_TOKEN_HASH_ALGORITHM = 'sha256';

function hashRefreshToken(refreshToken: string): string {
  return createHash(REFRESH_TOKEN_HASH_ALGORITHM).update(refreshToken).digest('hex');
}

function isSameRefreshTokenHash(storedHash: string, refreshToken: string): boolean {
  const expected = Buffer.from(storedHash, 'hex');
  const actual = Buffer.from(hashRefreshToken(refreshToken), 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

@Injectable()
export class AuthService {
  private readonly jwtConfig: JwtConfig;

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {
    // Resolved eagerly so a missing JWT secret fails app startup instead of
    // the first login/register request.
    this.jwtConfig = jwtConfig(config);
  }

  private async signTokens(user: {
    id: string;
    email: string;
  }): Promise<TokenPair> {
    const payload = { sub: user.id, email: user.email };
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

  private async persistRefresh(userId: string, refreshToken: string) {
    await this.users.setRefreshTokenHash(userId, hashRefreshToken(refreshToken));
  }

  async issueFor(user: { id: string; email: string }): Promise<TokenPair> {
    const tokens = await this.signTokens(user);
    await this.persistRefresh(user.id, tokens.refreshToken);
    return tokens;
  }

  async register(dto: RegisterDto): Promise<TokenPair> {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already registered');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.createWithDefaults({
      email: dto.email,
      displayName: dto.displayName,
      provider: 'local',
      passwordHash,
    });
    return this.issueFor(user);
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.users.findByEmail(dto.email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return this.issueFor(user);
  }

  async validateOAuthUser(data: {
    email: string;
    displayName: string;
    provider: AuthProvider;
    googleId?: string;
    emailVerified: boolean;
  }): Promise<User> {
    if (!data.emailVerified || !data.email) {
      throw new UnauthorizedException('Email is not verified by the provider');
    }
    const existing = await this.users.findByEmail(data.email);
    if (existing && data.googleId && existing.googleId === data.googleId) return existing;
    if (existing && data.googleId) {
      return this.users.linkGoogleAccount(existing.id, data.googleId);
    }
    if (existing) return existing;
    return this.users.createWithDefaults({
      email: data.email,
      displayName: data.displayName,
      provider: data.provider,
      googleId: data.googleId ?? null,
    });
  }

  async refresh(userId: string, refreshToken: string): Promise<TokenPair> {
    const user = await this.users.findById(userId);
    if (!user || !user.refreshTokenHash) {
      throw new UnauthorizedException('Access denied');
    }
    if (!isSameRefreshTokenHash(user.refreshTokenHash, refreshToken)) {
      throw new UnauthorizedException('Access denied');
    }
    return this.issueFor(user);
  }

  async logout(userId: string): Promise<void> {
    await this.users.setRefreshTokenHash(userId, null);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user || user.provider !== 'local') return;

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(rawToken, 10);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await this.users.setPasswordResetToken(user.id, tokenHash, expiresAt);

    const clientUrl = this.config.get<string>('CLIENT_URL', 'http://localhost:3000');
    const resetLink = `${clientUrl}/reset-password?uid=${user.id}&token=${rawToken}`;

    try {
      await this.mailer.sendMail({
        to: user.email,
        subject: 'Wydajnik — скидання пароля',
        text: buildResetPasswordEmailText(resetLink),
        html: buildResetPasswordEmailHtml(resetLink),
      });
    } catch {
      throw new InternalServerErrorException('Failed to send reset email');
    }
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const user = await this.users.findById(dto.uid);
    if (
      !user ||
      !user.passwordResetTokenHash ||
      !user.passwordResetTokenExpiresAt ||
      user.passwordResetTokenExpiresAt.getTime() < Date.now()
    ) {
      throw new BadRequestException('Reset link is invalid or has expired');
    }

    const ok = await bcrypt.compare(dto.token, user.passwordResetTokenHash);
    if (!ok) throw new BadRequestException('Reset link is invalid or has expired');

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.users.resetPassword(user.id, passwordHash);
  }
}
