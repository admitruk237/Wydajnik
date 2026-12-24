import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { buildDefaultContractSettings } from '../../contract-settings/factories/default-contract-settings.factory';
import { DailyEntry } from '../../entries/entities/daily-entry.entity';
import { buildDefaultSettings } from '../../settings/factories/default-settings.factory';
import { USERS_ERRORS } from '../constants/users.constants';
import { CurrentUserResponse } from '../dto';
import { User } from '../entities/user.entity';
import type { NewUser } from '../types/users.types';

const REVOKED_CREDENTIALS = {
  passwordResetTokenHash: null,
  passwordResetTokenExpiresAt: null,
  refreshTokenHash: null,
};

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  public findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id }, relations: ['settings'] });
  }

  public findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email }, relations: ['settings'] });
  }

  public async getCurrentUser(id: string): Promise<CurrentUserResponse> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException(USERS_ERRORS.NOT_FOUND);
    return CurrentUserResponse.from(user, await this.hasEntries(id));
  }

  public createWithDefaults({ email, displayName, provider, passwordHash, googleId }: NewUser): Promise<User> {
    const user = this.users.create({
      email,
      displayName: displayName ?? '',
      provider,
      passwordHash: passwordHash ?? null,
      googleId: googleId ?? null,
      onboardingCompleted: false,
      settings: buildDefaultSettings(),
      contractSettings: buildDefaultContractSettings(),
    });
    return this.users.save(user);
  }

  public async linkGoogleAccount(id: string, googleId: string): Promise<User> {
    await this.users.update({ id }, { googleId, provider: 'google', passwordHash: null, ...REVOKED_CREDENTIALS });
    return this.users.findOneOrFail({ where: { id } });
  }

  public async setRefreshTokenHash(id: string, refreshTokenHash: string | null): Promise<void> {
    await this.users.update({ id }, { refreshTokenHash });
  }

  public async setPasswordResetToken(id: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.users.update({ id }, { passwordResetTokenHash: tokenHash, passwordResetTokenExpiresAt: expiresAt });
  }

  public async resetPassword(id: string, passwordHash: string): Promise<void> {
    await this.users.update({ id }, { passwordHash, ...REVOKED_CREDENTIALS });
  }

  public async markOnboarded(id: string): Promise<void> {
    await this.users.update({ id }, { onboardingCompleted: true });
  }

  public async deleteAccount(id: string): Promise<void> {
    const { affected } = await this.users.delete({ id });
    if (!affected) throw new NotFoundException(USERS_ERRORS.NOT_FOUND);
  }

  private hasEntries(userId: string): Promise<boolean> {
    return this.users.manager.exists(DailyEntry, { where: { user: { id: userId } } });
  }
}
