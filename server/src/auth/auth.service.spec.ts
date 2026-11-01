import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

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
    createWithDefaults: jest.fn(),
    setRefreshTokenHash: jest.fn(),
    findById: jest.fn(),
    setPasswordResetToken: jest.fn(),
    resetPassword: jest.fn(),
    linkGoogleAccount: jest.fn(),
  } as any;

  const jwtService = {
    signAsync: jest.fn().mockResolvedValue('signed-token'),
  } as any;

  const mailer = {
    sendMail: jest.fn().mockResolvedValue(undefined),
  } as any;

  const config = { get: jest.fn().mockReturnValue('secret') } as any;

  let svc: AuthService;
  beforeEach(() => {
    jest.clearAllMocks();
    svc = new AuthService(usersService, jwtService, mailer, config);
  });

  it('registers a new user and returns tokens', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.createWithDefaults.mockImplementation(async (d: any) => ({
      ...user,
      ...d,
    }));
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
    await expect(
      svc.login({ email: 'a@b.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  describe('forgotPassword', () => {
    it('does nothing for an unknown email', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await svc.forgotPassword('nobody@example.com');
      expect(mailer.sendMail).not.toHaveBeenCalled();
      expect(usersService.setPasswordResetToken).not.toHaveBeenCalled();
    });

    it('does nothing for a google-only account', async () => {
      usersService.findByEmail.mockResolvedValue({
        ...user,
        provider: 'google',
        passwordHash: null,
      });
      await svc.forgotPassword('a@b.com');
      expect(mailer.sendMail).not.toHaveBeenCalled();
      expect(usersService.setPasswordResetToken).not.toHaveBeenCalled();
    });

    it('stores a hashed token and emails the reset link for a local account', async () => {
      usersService.findByEmail.mockResolvedValue(user);
      await svc.forgotPassword('a@b.com');
      expect(usersService.setPasswordResetToken).toHaveBeenCalledWith(
        'u1',
        expect.any(String),
        expect.any(Date),
      );
      expect(mailer.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'a@b.com' }),
      );
    });
  });

  describe('resetPassword', () => {
    it('resets the password when the token is valid', async () => {
      const rawToken = 'raw-token';
      const tokenHash = await bcrypt.hash(rawToken, 10);
      usersService.findById.mockResolvedValue({
        ...user,
        passwordResetTokenHash: tokenHash,
        passwordResetTokenExpiresAt: new Date(Date.now() + 60_000),
      });
      await svc.resetPassword({ uid: 'u1', token: rawToken, newPassword: 'newpassword123' });
      expect(usersService.resetPassword).toHaveBeenCalledWith('u1', expect.any(String));
    });

    it('rejects an expired token', async () => {
      const rawToken = 'raw-token';
      const tokenHash = await bcrypt.hash(rawToken, 10);
      usersService.findById.mockResolvedValue({
        ...user,
        passwordResetTokenHash: tokenHash,
        passwordResetTokenExpiresAt: new Date(Date.now() - 1000),
      });
      await expect(
        svc.resetPassword({ uid: 'u1', token: rawToken, newPassword: 'newpassword123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(usersService.resetPassword).not.toHaveBeenCalled();
    });

    it('rejects a wrong token', async () => {
      const tokenHash = await bcrypt.hash('correct-token', 10);
      usersService.findById.mockResolvedValue({
        ...user,
        passwordResetTokenHash: tokenHash,
        passwordResetTokenExpiresAt: new Date(Date.now() + 60_000),
      });
      await expect(
        svc.resetPassword({ uid: 'u1', token: 'wrong-token', newPassword: 'newpassword123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(usersService.resetPassword).not.toHaveBeenCalled();
    });

    it('rejects when there is no pending reset token', async () => {
      usersService.findById.mockResolvedValue({ ...user });
      await expect(
        svc.resetPassword({ uid: 'u1', token: 'anything', newPassword: 'newpassword123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('refresh', () => {
    const sharedPrefix = 'h'.repeat(80);
    const issuedToken = `${sharedPrefix}.issued-signature`;
    const otherToken = `${sharedPrefix}.other-signature`;

    async function storedHashFor(token: string): Promise<string> {
      jwtService.signAsync.mockResolvedValueOnce('access').mockResolvedValueOnce(token);
      await svc.issueFor(user);
      return usersService.setRefreshTokenHash.mock.calls.at(-1)[1];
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
      await expect(
        svc.validateOAuthUser({ ...googleLogin, emailVerified: false }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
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
