import { BadRequestException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { primaryClientUrl } from '../../common/config/client-url.config';
import { MailerService } from '../../common/mailer/mailer.service';
import { UsersService } from '../../users/services/users.service';
import {
  AUTH_ERRORS,
  CLIENT_RESET_PASSWORD_PATH,
  PASSWORD_HASH_ROUNDS,
  RESET_TOKEN_BYTES,
  RESET_TOKEN_TTL_MS,
} from '../constants/auth.constants';
import type { ResetPasswordBody } from '../dto';
import {
  RESET_PASSWORD_EMAIL_SUBJECT,
  buildResetPasswordEmailHtml,
  buildResetPasswordEmailText,
} from '../templates/reset-password-mail.template';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly users: UsersService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  public async requestReset(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (user?.provider !== 'local') return;

    const token = randomBytes(RESET_TOKEN_BYTES).toString('hex');
    const tokenHash = await bcrypt.hash(token, PASSWORD_HASH_ROUNDS);
    await this.users.setPasswordResetToken(user.id, tokenHash, new Date(Date.now() + RESET_TOKEN_TTL_MS));
    await this.sendResetEmail(user.email, this.buildResetLink(user.id, token));
  }

  public async resetPassword({ uid, token, newPassword }: ResetPasswordBody): Promise<void> {
    const user = await this.users.findById(uid);
    const isPending = user?.passwordResetTokenExpiresAt && user.passwordResetTokenExpiresAt.getTime() >= Date.now();
    if (!isPending || !user.passwordResetTokenHash) {
      throw new BadRequestException(AUTH_ERRORS.RESET_LINK_INVALID);
    }

    const isTokenValid = await bcrypt.compare(token, user.passwordResetTokenHash);
    if (!isTokenValid) throw new BadRequestException(AUTH_ERRORS.RESET_LINK_INVALID);

    await this.users.resetPassword(user.id, await bcrypt.hash(newPassword, PASSWORD_HASH_ROUNDS));
  }

  private buildResetLink(userId: string, token: string): string {
    return `${primaryClientUrl(this.config)}${CLIENT_RESET_PASSWORD_PATH}?uid=${userId}&token=${token}`;
  }

  private async sendResetEmail(to: string, resetLink: string): Promise<void> {
    try {
      await this.mailer.sendMail({
        to,
        subject: RESET_PASSWORD_EMAIL_SUBJECT,
        text: buildResetPasswordEmailText(resetLink),
        html: buildResetPasswordEmailHtml(resetLink),
      });
    } catch (error: unknown) {
      this.logger.error(AUTH_ERRORS.RESET_EMAIL_FAILED, error instanceof Error ? error.stack : String(error));
      throw new InternalServerErrorException(AUTH_ERRORS.RESET_EMAIL_FAILED);
    }
  }
}
