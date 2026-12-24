import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { mockOf } from '../../common/testing/mock-of';
import type { UsersService } from '../../users/services/users.service';
import type { NewUser } from '../../users/types/users.types';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';

describe('AuthService', () => {
  const user = {
    id: 'u1',
    email: 'a@b.com',
    passwordHash: null as string | null,
    provider: 'local',
    passwordResetTokenHash: null as string | null,
    passwordResetTokenExpiresAt: null as Date | null,
  };

  const usersService = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    createWithDefaults: jest.fn(),
    setRefreshTokenHash: jest.fn(),
    linkGoogleAccount: jest.fn(),
  };
  const jwtService = { signAsync: jest.fn().mockResolvedValue('signed-token') };
  const config = { get: jest.fn().mockReturnValue('secret') };

  const tokens = new TokenService(
    mockOf<UsersService>(usersService),
    mockOf<JwtService>(jwtService),
    mockOf<ConfigService>(config),
  );
  const svc = new AuthService(mockOf<UsersService>(usersService), tokens);

  beforeEach(() => jest.clearAllMocks());

  it('registers a new user and returns tokens', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.createWithDefaults.mockImplementation((newUser: NewUser) => Promise.resolve({ ...user, ...newUser }));
    const result = await svc.register({
      email: 'a@b.com',
      password: 'password123',
    });
    expect(result.accessToken).toBe('signed-token');
    expect(result.refreshToken).toBe('signed-token');
    expect(usersService.setRefreshTokenHash).toHaveBeenCalled();
  });

  it('rejects login with a wrong password', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...user,
      passwordHash: '$2b$10$invalidhashvalue................',
    });
    await expect(svc.login({ email: 'a@b.com', password: 'wrong' })).rejects.toBeInstanceOf(UnauthorizedException);
  });

  describe('refresh', () => {
    const sharedPrefix = 'h'.repeat(80);
    const issuedToken = `${sharedPrefix}.issued-signature`;
    const otherToken = `${sharedPrefix}.other-signature`;

    async function storedHashFor(token: string): Promise<string> {
      jwtService.signAsync.mockResolvedValueOnce('access').mockResolvedValueOnce(token);
      await tokens.issueFor(user);
      const [, storedHash] = usersService.setRefreshTokenHash.mock.lastCall as [string, string];
      return storedHash;
    }

    it('accepts the refresh token that was issued last', async () => {
      const refreshTokenHash = await storedHashFor(issuedToken);
      usersService.findById.mockResolvedValue({ ...user, refreshTokenHash });
      await expect(svc.refresh('u1', issuedToken)).resolves.toBeDefined();
    });

    it('rejects an older token that shares the first 72 bytes with the issued one', async () => {
      const refreshTokenHash = await storedHashFor(issuedToken);
      usersService.findById.mockResolvedValue({ ...user, refreshTokenHash });
      await expect(svc.refresh('u1', otherToken)).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('validateOAuthUser', () => {
    const googleLogin = {
      email: 'a@b.com',
      displayName: 'A',
      provider: 'google' as const,
      googleId: 'g-1',
      emailVerified: true,
    };

    it('rejects an email the provider has not verified', async () => {
      await expect(svc.validateOAuthUser({ ...googleLogin, emailVerified: false })).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(usersService.findByEmail).not.toHaveBeenCalled();
    });

    it('returns the account already linked to the same Google id', async () => {
      const linked = { ...user, provider: 'google', googleId: 'g-1' };
      usersService.findByEmail.mockResolvedValue(linked);
      await expect(svc.validateOAuthUser(googleLogin)).resolves.toBe(linked);
      expect(usersService.linkGoogleAccount).not.toHaveBeenCalled();
    });

    it('links a pre-registered local account and drops its password', async () => {
      usersService.findByEmail.mockResolvedValue({ ...user, googleId: null, passwordHash: 'attacker' });
      usersService.linkGoogleAccount.mockResolvedValue({ ...user, provider: 'google', googleId: 'g-1' });
      const result = await svc.validateOAuthUser(googleLogin);
      expect(usersService.linkGoogleAccount).toHaveBeenCalledWith('u1', 'g-1');
      expect(result.googleId).toBe('g-1');
    });

    it('creates a new account when the email is unknown', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.createWithDefaults.mockResolvedValue({ ...user, provider: 'google', googleId: 'g-1' });
      await svc.validateOAuthUser(googleLogin);
      expect(usersService.createWithDefaults).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'a@b.com', googleId: 'g-1', provider: 'google' }),
      );
    });
  });
});
