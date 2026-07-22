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
});
