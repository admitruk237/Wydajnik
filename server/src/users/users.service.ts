import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, AuthProvider } from './entities/user.entity';
import { DailyEntry } from '../entries/entities/daily-entry.entity';
import { buildDefaultSettings } from '../settings/default-settings';
import { buildDefaultContractSettings } from '../contract-settings/default-contract-settings';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id }, relations: ['settings'] });
  }

  hasEntries(id: string): Promise<boolean> {
    return this.users.manager.exists(DailyEntry, { where: { user: { id } } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email }, relations: ['settings'] });
  }

  async createWithDefaults(data: {
    email: string;
    displayName?: string;
    provider: AuthProvider;
    passwordHash?: string | null;
    googleId?: string | null;
  }): Promise<User> {
    const user = this.users.create({
      email: data.email,
      displayName: data.displayName ?? '',
      provider: data.provider,
      passwordHash: data.passwordHash ?? null,
      googleId: data.googleId ?? null,
      onboardingCompleted: false,
      settings: buildDefaultSettings(),
      contractSettings: buildDefaultContractSettings(),
    });
    return this.users.save(user);
  }

  async linkGoogleAccount(id: string, googleId: string): Promise<User> {
    await this.users.update(
      { id },
      {
        googleId,
        provider: 'google',
        passwordHash: null,
        passwordResetTokenHash: null,
        passwordResetTokenExpiresAt: null,
        refreshTokenHash: null,
      },
    );
    return this.users.findOneOrFail({ where: { id } });
  }

  async setRefreshTokenHash(id: string, hash: string | null): Promise<void> {
    await this.users.update({ id }, { refreshTokenHash: hash });
  }

  async setPasswordResetToken(id: string, hash: string, expiresAt: Date): Promise<void> {
    await this.users.update(
      { id },
      { passwordResetTokenHash: hash, passwordResetTokenExpiresAt: expiresAt },
    );
  }

  async resetPassword(id: string, passwordHash: string): Promise<void> {
    await this.users.update(
      { id },
      {
        passwordHash,
        passwordResetTokenHash: null,
        passwordResetTokenExpiresAt: null,
        refreshTokenHash: null,
      },
    );
  }

  async markOnboarded(id: string): Promise<void> {
    await this.users.update({ id }, { onboardingCompleted: true });
  }

  async deleteAccount(id: string): Promise<void> {
    const result = await this.users.delete({ id });
    if (!result.affected) throw new NotFoundException('User not found');
  }
}
