import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import type { MailerService } from '../../common/mailer/mailer.service';
import { mockOf } from '../../common/testing/mock-of';
import type { UsersService } from '../../users/services/users.service';
import { PasswordResetService } from './password-reset.service';

describe('PasswordResetService', () => {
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
    setPasswordResetToken: jest.fn(),
    resetPassword: jest.fn(),
  };
  const mailer = { sendMail: jest.fn().mockResolvedValue(undefined) };
  const config = { get: jest.fn().mockReturnValue('https://app.example') };

  const service = new PasswordResetService(
    mockOf<UsersService>(usersService),
    mockOf<MailerService>(mailer),
    mockOf<ConfigService>(config),
  );

  beforeEach(() => jest.clearAllMocks());

  describe('requestReset', () => {
    it('does nothing for an unknown email', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await service.requestReset('nobody@example.com');
      expect(mailer.sendMail).not.toHaveBeenCalled();
      expect(usersService.setPasswordResetToken).not.toHaveBeenCalled();
    });

    it('does nothing for a google-only account', async () => {
      usersService.findByEmail.mockResolvedValue({
        ...user,
        provider: 'google',
        passwordHash: null,
      });
      await service.requestReset('a@b.com');
      expect(mailer.sendMail).not.toHaveBeenCalled();
      expect(usersService.setPasswordResetToken).not.toHaveBeenCalled();
    });

    it('stores a hashed token and emails the reset link for a local account', async () => {
      usersService.findByEmail.mockResolvedValue(user);
      await service.requestReset('a@b.com');
      expect(usersService.setPasswordResetToken).toHaveBeenCalledWith('u1', expect.any(String), expect.any(Date));
      expect(mailer.sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: 'a@b.com' }));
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
      await service.resetPassword({ uid: 'u1', token: rawToken, newPassword: 'newpassword123' });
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
        service.resetPassword({ uid: 'u1', token: rawToken, newPassword: 'newpassword123' }),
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
        service.resetPassword({ uid: 'u1', token: 'wrong-token', newPassword: 'newpassword123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(usersService.resetPassword).not.toHaveBeenCalled();
    });

    it('rejects when there is no pending reset token', async () => {
      usersService.findById.mockResolvedValue({ ...user });
      await expect(
        service.resetPassword({ uid: 'u1', token: 'anything', newPassword: 'newpassword123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
