import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthProvider, User } from '../users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { jwtConfig, type JwtConfig } from '../common/config/jwt.config';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly jwtConfig: JwtConfig;

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    config: ConfigService,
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
    const hash = await bcrypt.hash(refreshToken, 10);
    await this.users.setRefreshTokenHash(userId, hash);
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
    facebookId?: string;
  }): Promise<User> {
    const existing = await this.users.findByEmail(data.email);
    if (existing) return existing;
    return this.users.createWithDefaults({
      email: data.email,
      displayName: data.displayName,
      provider: data.provider,
      googleId: data.googleId ?? null,
      facebookId: data.facebookId ?? null,
    });
  }

  async refresh(userId: string, refreshToken: string): Promise<TokenPair> {
    const user = await this.users.findById(userId);
    if (!user || !user.refreshTokenHash) {
      throw new UnauthorizedException('Access denied');
    }
    const ok = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!ok) throw new UnauthorizedException('Access denied');
    return this.issueFor(user);
  }

  async logout(userId: string): Promise<void> {
    await this.users.setRefreshTokenHash(userId, null);
  }
}
