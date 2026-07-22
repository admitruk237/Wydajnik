# Password Reset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a local-provider user recover access via "forgot password → email link → set new password", without breaking OAuth-only accounts or leaking whether an email is registered.

**Architecture:** Reset tokens are random, bcrypt-hashed, and stored on `User` (mirrors the existing `refreshTokenHash` pattern) with a 30-minute expiry — no new table. Email delivery moves out of `ContactService` into a shared `common/mailer/MailerService` so both `contact` and `auth` reuse one nodemailer transporter. The reset-password screen is a new standalone page (`/reset-password?uid=&token=`) since it's opened from an email link outside the app's session state, following the existing `widgets/auth-callback` pattern. The "forgot password" request itself stays inside the existing login/register dialog as a third tab state.

**Tech Stack:** NestJS (TypeORM/Postgres, class-validator, bcryptjs, nodemailer, `@nestjs/throttler`), Next.js/React (react-hook-form + zod, TanStack Query, next-intl, Sonner).

## Global Constraints

- Reset token TTL: 30 minutes.
- `POST /auth/forgot-password` always resolves 200 regardless of whether the email exists or belongs to a `local` account (anti-enumeration).
- Google-only accounts (`provider: 'google'`, `passwordHash: null`) are silently ignored by `forgotPassword` — no email sent, no error.
- Successful reset clears `refreshTokenHash` too — logs the user out of every device.
- `NEVER use any`, no inline `style={{}}`, no hardcoded hex colors, `export function` only for components/hooks, Conventional Commits, no `git commit`/`push` without explicit approval (per `AGENTS.md` / `.claude/rules/git.md`).
- Client forms: react-hook-form + zod, `zodResolver`, validated only via schema (`.claude/rules/api.md`).
- Server: controllers stay thin, business logic in services; routes referenced via `constants/*.routes.ts`, never string literals (`.claude/rules/nest-module.md`).

---

### Task 1: `User` entity — password reset columns + migration

**Files:**
- Modify: `server/src/users/entities/user.entity.ts`
- Create: `server/src/db/migrations/1784400000000-AddPasswordResetToken.ts`

**Interfaces:**
- Produces: `User.passwordResetTokenHash: string | null`, `User.passwordResetTokenExpiresAt: Date | null` — consumed by `UsersService` (Task 4) and `AuthService` (Task 6).

- [ ] **Step 1: Add the two columns to the entity**

In `server/src/users/entities/user.entity.ts`, add after the existing `refreshTokenHash` column:

```ts
  @Column({ type: 'varchar', nullable: true })
  refreshTokenHash: string | null;

  @Column({ type: 'varchar', nullable: true })
  passwordResetTokenHash: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  passwordResetTokenExpiresAt: Date | null;
```

- [ ] **Step 2: Generate the migration**

Run from `server/`:
```
npm run migration:generate -- src/db/migrations/AddPasswordResetToken
```
Expected: a new file `server/src/db/migrations/<timestamp>-AddPasswordResetToken.ts` is created, containing `ALTER TABLE "users" ADD "passwordResetTokenHash" ...` and `ALTER TABLE "users" ADD "passwordResetTokenExpiresAt" ...` in its `up()`.

If the command fails because the dev database isn't reachable, create the file by hand instead at `server/src/db/migrations/1784400000000-AddPasswordResetToken.ts` with this exact content:

```ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPasswordResetToken1784400000000 implements MigrationInterface {
    name = 'AddPasswordResetToken1784400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "passwordResetTokenHash" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "passwordResetTokenExpiresAt" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "passwordResetTokenExpiresAt"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "passwordResetTokenHash"`);
    }
}
```

- [ ] **Step 3: Verify the server still typechecks**

Run from `server/`:
```
npx tsc --noEmit -p tsconfig.json
```
Expected: no output (no errors).

- [ ] **Step 4: Commit**

```bash
git add server/src/users/entities/user.entity.ts server/src/db/migrations/
git commit -m "feat(server): add password reset token columns to User"
```

---

### Task 2: Shared `MailerService` (`common/mailer/`)

**Files:**
- Create: `server/src/common/config/mail.config.ts`
- Create: `server/src/common/mailer/mailer.service.ts`
- Create: `server/src/common/mailer/mailer.module.ts`
- Test: `server/src/common/mailer/mailer.service.spec.ts`

**Interfaces:**
- Produces: `MailerService.sendMail({ to, subject, text, html, replyTo? }): Promise<void>`, `MailerService.senderAddress: string`, `MailerModule` (exports `MailerService`) — consumed by `ContactModule` (Task 3) and `AuthModule` (Task 7).

- [ ] **Step 1: Create `common/config/mail.config.ts`** (moved from `contact/mail.config.ts`, unchanged logic)

```ts
import { ConfigService } from '@nestjs/config';

export interface MailConfig {
  user: string;
  appPassword: string;
}

function required(config: ConfigService, key: string): string {
  const value = config.get<string>(key);
  if (!value) {
    throw new Error(`Missing required env var ${key}`);
  }
  return value;
}

export function mailConfig(config: ConfigService): MailConfig {
  return {
    user: required(config, 'GMAIL_USER'),
    appPassword: required(config, 'GMAIL_APP_PASSWORD'),
  };
}
```

- [ ] **Step 2: Write the failing test for `MailerService`**

Create `server/src/common/mailer/mailer.service.spec.ts`:

```ts
import * as nodemailer from 'nodemailer';
import { MailerService } from './mailer.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

describe('MailerService', () => {
  const sendMail = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });
  });

  function makeService(): MailerService {
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'GMAIL_USER') return 'owner@example.com';
        if (key === 'GMAIL_APP_PASSWORD') return 'app-password';
        return undefined;
      }),
    } as any;
    return new MailerService(config);
  }

  it('sends mail from the configured sender address', async () => {
    const mailer = makeService();
    await mailer.sendMail({
      to: 'user@example.com',
      subject: 'Subject',
      text: 'Text',
      html: '<p>Html</p>',
    });
    expect(sendMail).toHaveBeenCalledWith({
      from: 'owner@example.com',
      to: 'user@example.com',
      replyTo: undefined,
      subject: 'Subject',
      text: 'Text',
      html: '<p>Html</p>',
    });
  });

  it('throws at construction when GMAIL_USER is missing', () => {
    const config = { get: jest.fn().mockReturnValue(undefined) } as any;
    expect(() => new MailerService(config)).toThrow('Missing required env var GMAIL_USER');
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run from `server/`:
```
npx jest common/mailer/mailer.service.spec.ts
```
Expected: FAIL — `Cannot find module './mailer.service'`.

- [ ] **Step 4: Implement `MailerService`**

Create `server/src/common/mailer/mailer.service.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { mailConfig } from '../config/mail.config';

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

@Injectable()
export class MailerService {
  private readonly transporter: nodemailer.Transporter;
  readonly senderAddress: string;

  constructor(config: ConfigService) {
    const { user, appPassword } = mailConfig(config);
    this.senderAddress = user;
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass: appPassword },
    });
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    await this.transporter.sendMail({
      from: this.senderAddress,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  }
}
```

- [ ] **Step 5: Create `MailerModule`**

Create `server/src/common/mailer/mailer.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MailerService } from './mailer.service';

@Module({
  imports: [ConfigModule],
  providers: [MailerService],
  exports: [MailerService],
})
export class MailerModule {}
```

- [ ] **Step 6: Run the test to verify it passes**

Run from `server/`:
```
npx jest common/mailer/mailer.service.spec.ts
```
Expected: PASS (2 tests).

- [ ] **Step 7: Commit**

```bash
git add server/src/common/config/mail.config.ts server/src/common/mailer/
git commit -m "feat(server): add shared MailerService"
```

---

### Task 3: Refactor `ContactService`/`ContactModule` onto `MailerService`

**Files:**
- Modify: `server/src/contact/contact.service.ts`
- Modify: `server/src/contact/contact.module.ts`
- Delete: `server/src/contact/mail.config.ts` (superseded by `common/config/mail.config.ts` from Task 2)

**Interfaces:**
- Consumes: `MailerService.sendMail`, `MailerService.senderAddress` (Task 2).

- [ ] **Step 1: Delete the old module-local mail config**

```bash
rm server/src/contact/mail.config.ts
```

- [ ] **Step 2: Rewrite `contact.service.ts` to use `MailerService`**

Replace the full contents of `server/src/contact/contact.service.ts` with:

```ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { MailerService } from '../common/mailer/mailer.service';
import { SendContactDto } from './dto/send-contact.dto';
import { buildContactEmailHtml, buildContactEmailText } from './contact-mail.template';

@Injectable()
export class ContactService {
  constructor(private readonly mailer: MailerService) {}

  async send(dto: SendContactDto): Promise<void> {
    try {
      await this.mailer.sendMail({
        to: this.mailer.senderAddress,
        replyTo: dto.email,
        subject: `Wydajnik contact form — ${dto.name}`,
        text: buildContactEmailText(dto),
        html: buildContactEmailHtml(dto),
      });
    } catch {
      throw new InternalServerErrorException('Failed to send message');
    }
  }
}
```

- [ ] **Step 3: Update `contact.module.ts` to import `MailerModule`**

Replace the full contents of `server/src/contact/contact.module.ts` with:

```ts
import { Module } from '@nestjs/common';
import { MailerModule } from '../common/mailer/mailer.module';
import { ContactController } from './contact.controller';
import { ContactService } from './contact.service';

@Module({
  imports: [MailerModule],
  controllers: [ContactController],
  providers: [ContactService],
})
export class ContactModule {}
```

- [ ] **Step 4: Typecheck**

Run from `server/`:
```
npx tsc --noEmit -p tsconfig.json
```
Expected: no output.

- [ ] **Step 5: Commit**

```bash
git add server/src/contact/
git commit -m "refactor(server): route contact form mail through MailerService"
```

---

### Task 4: `UsersService` — password reset token + reset methods

**Files:**
- Modify: `server/src/users/users.service.ts`

**Interfaces:**
- Produces: `UsersService.setPasswordResetToken(id, hash, expiresAt): Promise<void>`, `UsersService.resetPassword(id, passwordHash): Promise<void>` — consumed by `AuthService` (Task 6).

- [ ] **Step 1: Add the two methods**

In `server/src/users/users.service.ts`, add after `setRefreshTokenHash`:

```ts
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
```

- [ ] **Step 2: Typecheck**

Run from `server/`:
```
npx tsc --noEmit -p tsconfig.json
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add server/src/users/users.service.ts
git commit -m "feat(server): add password reset methods to UsersService"
```

---

### Task 5: Auth DTOs, reset-password email template, routes

**Files:**
- Create: `server/src/auth/dto/forgot-password.dto.ts`
- Create: `server/src/auth/dto/reset-password.dto.ts`
- Create: `server/src/auth/reset-password-mail.template.ts`
- Modify: `server/src/auth/constants/auth.routes.ts`

**Interfaces:**
- Produces: `ForgotPasswordDto { email }`, `ResetPasswordDto { uid, token, newPassword }`, `buildResetPasswordEmailHtml(resetLink): string`, `buildResetPasswordEmailText(resetLink): string`, `AUTH_ROUTES.FORGOT_PASSWORD`, `AUTH_ROUTES.RESET_PASSWORD` — consumed by `AuthService`/`AuthController` (Tasks 6–7).

- [ ] **Step 1: Create `ForgotPasswordDto`**

```ts
import { IsEmail } from 'class-validator';

export class ForgotPasswordDto {
  @IsEmail()
  email: string;
}
```

- [ ] **Step 2: Create `ResetPasswordDto`**

```ts
import { IsString, IsUUID, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsUUID()
  uid: string;

  @IsString()
  token: string;

  @MinLength(8)
  newPassword: string;
}
```

- [ ] **Step 3: Create the email template**

Create `server/src/auth/reset-password-mail.template.ts`:

```ts
export function buildResetPasswordEmailHtml(resetLink: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0; padding:0; background-color:#f4f5f7; font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7; padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background-color:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.08);">
            <tr>
              <td style="background-color:#2b3a67; padding:24px 32px;">
                <span style="color:#ffffff; font-size:18px; font-weight:600;">Wydajnik — скидання пароля</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 20px; color:#111827; font-size:15px; line-height:1.6;">Ми отримали запит на скидання пароля для вашого акаунту. Натисніть кнопку нижче, щоб встановити новий пароль.</p>
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="border-radius:8px; background-color:#2b3a67;">
                      <a href="${resetLink}" style="display:inline-block; padding:12px 24px; color:#ffffff; font-size:14px; font-weight:600; text-decoration:none;">Скинути пароль</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:20px 0 0; color:#6b7280; font-size:13px;">Посилання дійсне 30 хвилин. Якщо це були не ви — просто ігноруйте цей лист, пароль лишиться без змін.</p>
              </td>
            </tr>
            <tr>
              <td style="background-color:#f9fafb; padding:16px 32px; text-align:center;">
                <span style="color:#9ca3af; font-size:12px;">Wydajnik</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildResetPasswordEmailText(resetLink: string): string {
  return `Скидання пароля Wydajnik\n\nПерейдіть за посиланням, щоб встановити новий пароль (дійсне 30 хвилин):\n${resetLink}\n\nЯкщо це були не ви — просто ігноруйте цей лист.`;
}
```

- [ ] **Step 4: Add the two new routes**

Replace the full contents of `server/src/auth/constants/auth.routes.ts` with:

```ts
export const AUTH_ROUTES = {
  ROOT: 'auth',
  REGISTER: 'register',
  LOGIN: 'login',
  REFRESH: 'refresh',
  LOGOUT: 'logout',
  ME: 'me',
  GOOGLE: 'google',
  GOOGLE_CALLBACK: 'google/callback',
  FORGOT_PASSWORD: 'forgot-password',
  RESET_PASSWORD: 'reset-password',
};
```

- [ ] **Step 5: Typecheck**

Run from `server/`:
```
npx tsc --noEmit -p tsconfig.json
```
Expected: no output.

- [ ] **Step 6: Commit**

```bash
git add server/src/auth/dto/forgot-password.dto.ts server/src/auth/dto/reset-password.dto.ts server/src/auth/reset-password-mail.template.ts server/src/auth/constants/auth.routes.ts
git commit -m "feat(server): add forgot/reset-password DTOs, email template, routes"
```

---

### Task 6: `AuthService.forgotPassword` / `resetPassword`

**Files:**
- Modify: `server/src/auth/auth.service.ts`
- Modify: `server/src/auth/auth.service.spec.ts`

**Interfaces:**
- Consumes: `UsersService.setPasswordResetToken`/`resetPassword` (Task 4), `MailerService.sendMail` (Task 2), `ForgotPasswordDto`/`ResetPasswordDto`/templates (Task 5), `User.passwordResetTokenHash`/`ExpiresAt` (Task 1).
- Produces: `AuthService.forgotPassword(email: string): Promise<void>`, `AuthService.resetPassword(dto: ResetPasswordDto): Promise<void>` — consumed by `AuthController` (Task 7).

- [ ] **Step 1: Write the failing tests**

Replace the full contents of `server/src/auth/auth.service.spec.ts` with:

```ts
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
```

- [ ] **Step 2: Run the tests to verify the new ones fail**

Run from `server/`:
```
npx jest auth/auth.service.spec.ts
```
Expected: FAIL — `svc.forgotPassword is not a function` (and similar for `resetPassword`), plus a constructor-arity mismatch since `AuthService` doesn't yet take a `MailerService`.

- [ ] **Step 3: Implement `forgotPassword`/`resetPassword` on `AuthService`**

Replace the full contents of `server/src/auth/auth.service.ts` with:

```ts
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
import { randomBytes } from 'crypto';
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
  }): Promise<User> {
    const existing = await this.users.findByEmail(data.email);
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
    const ok = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!ok) throw new UnauthorizedException('Access denied');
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
```

- [ ] **Step 4: Run the tests to verify they pass**

Run from `server/`:
```
npx jest auth/auth.service.spec.ts
```
Expected: PASS (9 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/auth/auth.service.ts server/src/auth/auth.service.spec.ts
git commit -m "feat(server): implement forgotPassword/resetPassword on AuthService"
```

---

### Task 7: `AuthController` endpoints + `AuthModule` wiring

**Files:**
- Modify: `server/src/auth/auth.controller.ts`
- Modify: `server/src/auth/auth.module.ts`

**Interfaces:**
- Consumes: `AuthService.forgotPassword`/`resetPassword` (Task 6), `AUTH_ROUTES.FORGOT_PASSWORD`/`RESET_PASSWORD` (Task 5), `ForgotPasswordDto`/`ResetPasswordDto` (Task 5), `MailerModule` (Task 2).
- Produces: `POST /auth/forgot-password`, `POST /auth/reset-password` — consumed by the client `features/auth-login/api/auth.ts` (Task 8).

- [ ] **Step 1: Add the two endpoints to `AuthController`**

In `server/src/auth/auth.controller.ts`, add the new imports next to the existing ones:

```ts
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
```

Add a second throttle constant next to `AUTH_ATTEMPT_THROTTLE`:

```ts
const AUTH_ATTEMPT_THROTTLE = { default: { limit: 5, ttl: 60_000 } };
const PASSWORD_RESET_THROTTLE = { default: { limit: 3, ttl: 60_000 } };
```

Add the two endpoints right after `logout` and before `me`:

```ts
  @Public()
  @Throttle(PASSWORD_RESET_THROTTLE)
  @HttpCode(200)
  @Post(AUTH_ROUTES.FORGOT_PASSWORD)
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<void> {
    await this.auth.forgotPassword(dto.email);
  }

  @Public()
  @Throttle(PASSWORD_RESET_THROTTLE)
  @HttpCode(200)
  @Post(AUTH_ROUTES.RESET_PASSWORD)
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    await this.auth.resetPassword(dto);
  }
```

- [ ] **Step 2: Wire `MailerModule` into `AuthModule`**

Replace the full contents of `server/src/auth/auth.module.ts` with:

```ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { MailerModule } from '../common/mailer/mailer.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { GoogleStrategy } from './strategies/google.strategy';

// Register the Google strategy only when its credentials are configured.
// passport-oauth2 throws at construction if clientID is missing, so without
// this guard an empty GOOGLE_ env would crash the whole server.
const oauthProviders = [
  ...(process.env.GOOGLE_CLIENT_ID ? [GoogleStrategy] : []),
];

@Module({
  imports: [PassportModule, JwtModule.register({}), ConfigModule, UsersModule, MailerModule],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtRefreshStrategy, ...oauthProviders],
  exports: [AuthService],
})
export class AuthModule {}
```

- [ ] **Step 3: Typecheck**

Run from `server/`:
```
npx tsc --noEmit -p tsconfig.json
```
Expected: no output.

- [ ] **Step 4: Run the full server test suite**

Run from `server/`:
```
npx jest
```
Expected: PASS, all suites green.

- [ ] **Step 5: Commit**

```bash
git add server/src/auth/auth.controller.ts server/src/auth/auth.module.ts
git commit -m "feat(server): expose forgot/reset-password endpoints"
```

---

### Task 8: Client — API layer, mutation hooks, zod schemas

**Files:**
- Modify: `client/shared/config/apiRoutes.ts`
- Modify: `client/features/auth-login/api/auth.ts`
- Create: `client/features/auth-login/model/useForgotPasswordMutation.ts`
- Create: `client/features/auth-login/model/useResetPasswordMutation.ts`
- Modify: `client/features/auth-login/model/schema.ts`

**Interfaces:**
- Produces: `forgotPassword({ email }): Promise<void>`, `resetPassword({ uid, token, newPassword }): Promise<void>`, `useForgotPasswordMutation()`, `useResetPasswordMutation()`, `createForgotPasswordSchema(tv)`, `createResetPasswordSchema(tv)` (+ their `FormInput`/`FormOutput` types) — consumed by Tasks 9 and 11.

- [ ] **Step 1: Add the two routes**

Replace the full contents of `client/shared/config/apiRoutes.ts` with:

```ts
export const AUTH_ROUTES = {
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
} as const;

export const CONTACT_ROUTES = {
  SEND: '/contact',
} as const;
```

- [ ] **Step 2: Add the two request functions**

In `client/features/auth-login/api/auth.ts`, append after `login`:

```ts
export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  uid: string;
  token: string;
  newPassword: string;
}

export async function forgotPassword(payload: ForgotPasswordPayload): Promise<void> {
  await apiClient.post(AUTH_ROUTES.FORGOT_PASSWORD, payload);
}

export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  await apiClient.post(AUTH_ROUTES.RESET_PASSWORD, payload);
}
```

- [ ] **Step 3: Add the two mutation hooks**

Create `client/features/auth-login/model/useForgotPasswordMutation.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import { forgotPassword } from '../api/auth';

export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: forgotPassword });
}
```

Create `client/features/auth-login/model/useResetPasswordMutation.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import { resetPassword } from '../api/auth';

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: resetPassword });
}
```

- [ ] **Step 4: Add the two zod schemas**

In `client/features/auth-login/model/schema.ts`, append after the `RegisterSchema` type exports:

```ts
export function createForgotPasswordSchema(tv: Translator) {
  return z.object({
    email: z.string().email(tv('email')),
  });
}

export type ForgotPasswordSchema = ReturnType<typeof createForgotPasswordSchema>;
export type ForgotPasswordFormInput = z.input<ForgotPasswordSchema>;
export type ForgotPasswordFormOutput = z.output<ForgotPasswordSchema>;

export function createResetPasswordSchema(tv: Translator) {
  return z
    .object({
      password: z.string().min(8, tv('passwordMin')),
      confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, {
      message: tv('passwordMismatch'),
      path: ['confirmPassword'],
    });
}

export type ResetPasswordSchema = ReturnType<typeof createResetPasswordSchema>;
export type ResetPasswordFormInput = z.input<ResetPasswordSchema>;
export type ResetPasswordFormOutput = z.output<ResetPasswordSchema>;
```

- [ ] **Step 5: Typecheck**

Run from `client/`:
```
npx tsc --noEmit -p tsconfig.json
```
Expected: no output.

- [ ] **Step 6: Commit**

```bash
git add client/shared/config/apiRoutes.ts client/features/auth-login/api/auth.ts client/features/auth-login/model/useForgotPasswordMutation.ts client/features/auth-login/model/useResetPasswordMutation.ts client/features/auth-login/model/schema.ts
git commit -m "feat(client): add forgot/reset-password API layer and schemas"
```

---

### Task 9: `useAuthTabs` — third tab state for "forgot password"

**Files:**
- Modify: `client/features/auth-login/model/useAuthTabs.ts`
- Modify: `client/features/auth-login/model/useAuthTabs.test.ts`

**Interfaces:**
- Consumes: `useForgotPasswordMutation` (Task 8), `createForgotPasswordSchema`/`ForgotPasswordFormInput`/`ForgotPasswordFormOutput` (Task 8).
- Produces: `useAuthTabs(...)` now also returns `forgotPasswordForm`, `handleForgotPassword`; `tab` type becomes `'login' | 'register' | 'forgot-password'` — consumed by Task 10.

- [ ] **Step 1: Write the failing tests**

In `client/features/auth-login/model/useAuthTabs.test.ts`, add the import and mock for the new mutation hook next to the existing ones:

```ts
import { useLoginMutation } from './useLoginMutation';
import { useRegisterMutation } from './useRegisterMutation';
import { useForgotPasswordMutation } from './useForgotPasswordMutation';
```

```ts
vi.mock('./useRegisterMutation', () => ({
  useRegisterMutation: vi.fn(),
}));

vi.mock('./useForgotPasswordMutation', () => ({
  useForgotPasswordMutation: vi.fn(),
}));
```

In the `beforeEach`, add a default mock next to the other two:

```ts
    vi.mocked(useRegisterMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
    vi.mocked(useForgotPasswordMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
    vi.mocked(useLoginMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
```

Add two new `it` blocks right before the final closing `});` of the `describe('useAuthTabs', ...)` block:

```ts
  it('requests a reset link, shows a success toast, and returns to the login tab', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useForgotPasswordMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    act(() => {
      result.current.setTab('forgot-password');
    });
    await act(async () => {
      await result.current.handleForgotPassword({ email: 'a@b.com' });
    });

    expect(mutateAsync).toHaveBeenCalledWith({ email: 'a@b.com' });
    expect(toast.success).toHaveBeenCalledWith('forgotPasswordSuccess');
    expect(result.current.tab).toBe('login');
  });

  it('shows the same success toast even if the request fails (anti-enumeration)', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(networkError);
    vi.mocked(useForgotPasswordMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleForgotPassword({ email: 'a@b.com' });
    });

    expect(toast.success).toHaveBeenCalledWith('forgotPasswordSuccess');
    expect(toast.error).not.toHaveBeenCalled();
  });
```

- [ ] **Step 2: Run the tests to verify the new ones fail**

Run from `client/`:
```
npx vitest run features/auth-login/model/useAuthTabs.test.ts
```
Expected: FAIL — `result.current.setTab` / `result.current.handleForgotPassword` is not a function.

- [ ] **Step 3: Extend `useAuthTabs`**

Replace the full contents of `client/features/auth-login/model/useAuthTabs.ts` with:

```ts
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getMe, meQueryKey, useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { useLoginMutation } from './useLoginMutation';
import { useRegisterMutation } from './useRegisterMutation';
import { useForgotPasswordMutation } from './useForgotPasswordMutation';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import { debugDetail, isNetworkError } from './authRequestError';
import {
  createLoginSchema,
  createRegisterSchema,
  createForgotPasswordSchema,
  type LoginFormInput,
  type LoginFormOutput,
  type RegisterFormInput,
  type RegisterFormOutput,
  type ForgotPasswordFormInput,
  type ForgotPasswordFormOutput,
} from './schema';

export type AuthTab = 'login' | 'register' | 'forgot-password';

interface UseAuthTabsResult {
  tab: AuthTab;
  setTab: (tab: AuthTab) => void;
  loginForm: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  handleLogin: (data: LoginFormOutput) => Promise<void>;
  registerForm: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>;
  handleRegister: (data: RegisterFormOutput) => Promise<void>;
  forgotPasswordForm: UseFormReturn<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>;
  handleForgotPassword: (data: ForgotPasswordFormOutput) => Promise<void>;
}

export function useAuthTabs(defaultTab: 'login' | 'register'): UseAuthTabsResult {
  const t = useTranslations('landing');
  const tv = useTranslations('validation');
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();
  const queryClient = useQueryClient();
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();
  const forgotPasswordMutation = useForgotPasswordMutation();

  const [tab, setTab] = useState<AuthTab>(defaultTab);

  useEffect(() => {
    if (!loading && user) {
      router.replace(getPostAuthRedirect(user));
    }
  }, [loading, user, router]);

  const loginSchema = useMemo(() => createLoginSchema(tv), [tv]);
  const loginForm = useForm<LoginFormInput, unknown, LoginFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleLogin = useCallback(
    async (data: LoginFormOutput) => {
      try {
        await loginMutation.mutateAsync({ email: data.email, password: data.password });
        const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
        router.replace(getPostAuthRedirect(me));
      } catch (err) {
        toast.error(isNetworkError(err) ? t('networkError') : t('loginError'), {
          description: debugDetail(err),
        });
      }
    },
    [loginMutation, queryClient, router, t],
  );

  const registerSchema = useMemo(() => createRegisterSchema(tv), [tv]);
  const registerForm = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  const handleRegister = useCallback(
    async (data: RegisterFormOutput) => {
      try {
        await registerMutation.mutateAsync({
          email: data.email,
          password: data.password,
          displayName: data.displayName || undefined,
        });
        const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
        router.replace(getPostAuthRedirect(me));
      } catch (err) {
        toast.error(isNetworkError(err) ? t('networkError') : t('registerError'), {
          description: debugDetail(err),
        });
      }
    },
    [registerMutation, queryClient, router, t],
  );

  const forgotPasswordSchema = useMemo(() => createForgotPasswordSchema(tv), [tv]);
  const forgotPasswordForm = useForm<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const handleForgotPassword = useCallback(
    async (data: ForgotPasswordFormOutput) => {
      // The server always resolves 200 (anti-enumeration), so the only way
      // this mutation rejects is a network-level failure. The success toast
      // fires either way — the user isn't told whether their email exists.
      await forgotPasswordMutation.mutateAsync({ email: data.email }).catch(() => undefined);
      toast.success(t('forgotPasswordSuccess'));
      forgotPasswordForm.reset();
      setTab('login');
    },
    [forgotPasswordMutation, forgotPasswordForm, t],
  );

  return {
    tab,
    setTab,
    loginForm,
    handleLogin,
    registerForm,
    handleRegister,
    forgotPasswordForm,
    handleForgotPassword,
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run from `client/`:
```
npx vitest run features/auth-login/model/useAuthTabs.test.ts
```
Expected: PASS (9 tests).

- [ ] **Step 5: Commit**

```bash
git add client/features/auth-login/model/useAuthTabs.ts client/features/auth-login/model/useAuthTabs.test.ts
git commit -m "feat(client): add forgot-password tab state to useAuthTabs"
```

---

### Task 10: Login dialog UI — "Forgot password?" link + new tab panel

**Files:**
- Modify: `client/features/auth-login/ui/LoginTabPanel.tsx`
- Create: `client/features/auth-login/ui/ForgotPasswordTabPanel.tsx`
- Modify: `client/features/auth-login/ui/LoginRegisterCard.tsx`

**Interfaces:**
- Consumes: `useAuthTabs()` result from Task 9 (`tab`, `setTab`, `forgotPasswordForm`, `handleForgotPassword`).

- [ ] **Step 1: Add the "Forgot password?" link to `LoginTabPanel`**

Replace the full contents of `client/features/auth-login/ui/LoginTabPanel.tsx` with:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { PasswordInput } from '@/shared/ui/password-input';
import { TabsContent } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { OAuthButtons } from './OAuthButtons';
import type { LoginFormInput, LoginFormOutput } from '../model/schema';

interface Props {
  form: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  onSubmit: (data: LoginFormOutput) => void;
  onForgotPasswordClick: () => void;
}

export function LoginTabPanel({ form, onSubmit, onForgotPasswordClick }: Props) {
  const t = useTranslations('landing');

  return (
    <TabsContent value="login" className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input type="email" placeholder={t('emailPlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>{t('password')}</FormLabel>
                  <button
                    type="button"
                    onClick={onForgotPasswordClick}
                    className="text-sm text-muted-foreground hover:text-foreground hover:underline"
                  >
                    {t('forgotPasswordLink')}
                  </button>
                </div>
                <FormControl>
                  <PasswordInput {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            variant="default"
            size="lg"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {t('loginButton')}
          </Button>
        </form>
      </Form>
      <OAuthButtons />
    </TabsContent>
  );
}
```

- [ ] **Step 2: Create `ForgotPasswordTabPanel`**

Create `client/features/auth-login/ui/ForgotPasswordTabPanel.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { TabsContent } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import type { ForgotPasswordFormInput, ForgotPasswordFormOutput } from '../model/schema';

interface Props {
  form: UseFormReturn<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>;
  onSubmit: (data: ForgotPasswordFormOutput) => void;
  onBackToLoginClick: () => void;
}

export function ForgotPasswordTabPanel({ form, onSubmit, onBackToLoginClick }: Props) {
  const t = useTranslations('landing');

  return (
    <TabsContent value="forgot-password" className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input type="email" placeholder={t('emailPlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            variant="default"
            size="lg"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {t('forgotPasswordButton')}
          </Button>
        </form>
      </Form>
      <button
        type="button"
        onClick={onBackToLoginClick}
        className="w-full text-center text-sm text-muted-foreground hover:text-foreground hover:underline"
      >
        {t('backToLogin')}
      </button>
    </TabsContent>
  );
}
```

- [ ] **Step 3: Wire both into `LoginRegisterCard`**

Replace the full contents of `client/features/auth-login/ui/LoginRegisterCard.tsx` with:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useAuthTabs } from '../model/useAuthTabs';
import { LoginTabPanel } from './LoginTabPanel';
import { RegisterTabPanel } from './RegisterTabPanel';
import { ForgotPasswordTabPanel } from './ForgotPasswordTabPanel';

interface Props {
  defaultTab: 'login' | 'register';
}

export function LoginRegisterCard({ defaultTab }: Props) {
  const t = useTranslations('landing');
  const {
    tab,
    setTab,
    loginForm,
    handleLogin,
    registerForm,
    handleRegister,
    forgotPasswordForm,
    handleForgotPassword,
  } = useAuthTabs(defaultTab);

  const titleKey =
    tab === 'login'
      ? 'welcomeBackTitle'
      : tab === 'register'
        ? 'createAccountTitle'
        : 'forgotPasswordTitle';
  const subtitleKey =
    tab === 'login'
      ? 'welcomeBackSubtitle'
      : tab === 'register'
        ? 'createAccountSubtitle'
        : 'forgotPasswordSubtitle';

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(titleKey)}</h2>
        <p className="mt-1 text-muted-foreground">{t(subtitleKey)}</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
        {tab !== 'forgot-password' && (
          <TabsList className="relative grid w-full grid-cols-2">
            <motion.span
              className="absolute inset-y-1.5 left-1.5 z-0 w-[calc(50%-6px)] rounded-sm bg-background shadow-sm dark:bg-white/10"
              animate={{ x: tab === 'login' ? '0%' : '100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            />
            <TabsTrigger
              value="login"
              className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              {t('loginTab')}
            </TabsTrigger>
            <TabsTrigger
              value="register"
              className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              {t('registerTab')}
            </TabsTrigger>
          </TabsList>
        )}

        <LoginTabPanel
          form={loginForm}
          onSubmit={handleLogin}
          onForgotPasswordClick={() => setTab('forgot-password')}
        />
        <RegisterTabPanel form={registerForm} onSubmit={handleRegister} />
        <ForgotPasswordTabPanel
          form={forgotPasswordForm}
          onSubmit={handleForgotPassword}
          onBackToLoginClick={() => setTab('login')}
        />
      </Tabs>
    </div>
  );
}
```

- [ ] **Step 4: Typecheck and lint**

Run from `client/`:
```
npx tsc --noEmit -p tsconfig.json
npx eslint features/auth-login/ui/LoginTabPanel.tsx features/auth-login/ui/ForgotPasswordTabPanel.tsx features/auth-login/ui/LoginRegisterCard.tsx
```
Expected: no output from either command.

- [ ] **Step 5: Commit**

```bash
git add client/features/auth-login/ui/LoginTabPanel.tsx client/features/auth-login/ui/ForgotPasswordTabPanel.tsx client/features/auth-login/ui/LoginRegisterCard.tsx
git commit -m "feat(client): add forgot-password panel to the login dialog"
```

---

### Task 11: `ResetPasswordForm` feature (new-password screen)

**Files:**
- Create: `client/features/auth-login/model/useResetPasswordForm.ts`
- Create: `client/features/auth-login/model/useResetPasswordForm.test.ts`
- Create: `client/features/auth-login/ui/ResetPasswordForm.tsx`
- Modify: `client/features/auth-login/index.ts`

**Interfaces:**
- Consumes: `useResetPasswordMutation`, `createResetPasswordSchema`, `ResetPasswordFormOutput` (Task 8).
- Produces: `ResetPasswordForm({ uid, token }: { uid: string; token: string })` (exported from the feature's public API) — consumed by `widgets/reset-password` (Task 12).

- [ ] **Step 1: Write the failing tests**

Create `client/features/auth-login/model/useResetPasswordForm.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { toast } from 'sonner';
import { useRouter } from '@/i18n/navigation';
import { useResetPasswordForm } from './useResetPasswordForm';
import { useResetPasswordMutation } from './useResetPasswordMutation';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('./useResetPasswordMutation', () => ({
  useResetPasswordMutation: vi.fn(),
}));

describe('useResetPasswordForm', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue({ replace } as any);
  });

  it('submits the new password and redirects on success', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useResetPasswordMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useResetPasswordForm({ uid: 'u1', token: 'tok' }));

    await act(async () => {
      await result.current.onValid({ password: 'newpassword1', confirmPassword: 'newpassword1' });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      uid: 'u1',
      token: 'tok',
      newPassword: 'newpassword1',
    });
    expect(toast.success).toHaveBeenCalledWith('resetPasswordSuccess');
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('shows an error toast when the link is invalid or expired', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new Error('Bad Request'));
    vi.mocked(useResetPasswordMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useResetPasswordForm({ uid: 'u1', token: 'tok' }));

    await act(async () => {
      await result.current.onValid({ password: 'newpassword1', confirmPassword: 'newpassword1' });
    });

    expect(toast.error).toHaveBeenCalledWith('resetPasswordError');
    expect(replace).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run from `client/`:
```
npx vitest run features/auth-login/model/useResetPasswordForm.test.ts
```
Expected: FAIL — `Cannot find module './useResetPasswordForm'`.

- [ ] **Step 3: Implement `useResetPasswordForm`**

Create `client/features/auth-login/model/useResetPasswordForm.ts`:

```ts
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useRouter } from '@/i18n/navigation';
import { createResetPasswordSchema, type ResetPasswordFormOutput } from './schema';
import { useResetPasswordMutation } from './useResetPasswordMutation';

interface Props {
  uid: string;
  token: string;
}

export function useResetPasswordForm({ uid, token }: Props) {
  const t = useTranslations('auth');
  const tv = useTranslations('validation');
  const router = useRouter();
  const resetPasswordMutation = useResetPasswordMutation();

  const form = useForm({
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
    resolver: zodResolver(createResetPasswordSchema(tv)),
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });

  async function onValid(data: ResetPasswordFormOutput) {
    try {
      await resetPasswordMutation.mutateAsync({ uid, token, newPassword: data.password });
      toast.success(t('resetPasswordSuccess'));
      router.replace('/');
    } catch {
      toast.error(t('resetPasswordError'));
    }
  }

  return { form, onValid };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run from `client/`:
```
npx vitest run features/auth-login/model/useResetPasswordForm.test.ts
```
Expected: PASS (2 tests).

- [ ] **Step 5: Create `ResetPasswordForm`**

Create `client/features/auth-login/ui/ResetPasswordForm.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { PasswordInput } from '@/shared/ui/password-input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { useResetPasswordForm } from '../model/useResetPasswordForm';

interface Props {
  uid: string;
  token: string;
}

export function ResetPasswordForm({ uid, token }: Props) {
  const t = useTranslations('auth');
  const { form, onValid } = useResetPasswordForm({ uid, token });

  return (
    <Card>
      <CardContent className="space-y-4 pt-4 sm:space-y-6 sm:pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onValid)} className="space-y-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('newPassword')}</FormLabel>
                  <FormControl>
                    <PasswordInput {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('confirmPassword')}</FormLabel>
                  <FormControl>
                    <PasswordInput {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              variant="default"
              size="lg"
              className="w-full"
              disabled={form.formState.isSubmitting}
            >
              {t('resetPasswordButton')}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 6: Export it from the feature's public API**

In `client/features/auth-login/index.ts`, add:

```ts
export { ResetPasswordForm } from './ui/ResetPasswordForm';
```

- [ ] **Step 7: Typecheck and lint**

Run from `client/`:
```
npx tsc --noEmit -p tsconfig.json
npx eslint features/auth-login/model/useResetPasswordForm.ts features/auth-login/ui/ResetPasswordForm.tsx features/auth-login/index.ts
```
Expected: no output from either command.

- [ ] **Step 8: Commit**

```bash
git add client/features/auth-login/model/useResetPasswordForm.ts client/features/auth-login/model/useResetPasswordForm.test.ts client/features/auth-login/ui/ResetPasswordForm.tsx client/features/auth-login/index.ts
git commit -m "feat(client): add ResetPasswordForm feature"
```

---

### Task 12: `widgets/reset-password` + `/reset-password` page

**Files:**
- Create: `client/widgets/reset-password/ui/ResetPassword.tsx`
- Create: `client/widgets/reset-password/index.ts`
- Create: `client/app/[locale]/reset-password/page.tsx`
- Modify: `.claude/rules/widgets.md`

**Interfaces:**
- Consumes: `ResetPasswordForm` (Task 11).

- [ ] **Step 1: Create the widget**

Create `client/widgets/reset-password/ui/ResetPassword.tsx`:

```tsx
'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ResetPasswordForm } from '@/features/auth-login';

export function ResetPassword() {
  const t = useTranslations('auth');
  const searchParams = useSearchParams();
  const uid = searchParams.get('uid');
  const token = searchParams.get('token');

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('resetPasswordTitle')}</h1>
      {uid && token ? (
        <>
          <p className="text-muted-foreground">{t('resetPasswordSubtitle')}</p>
          <ResetPasswordForm uid={uid} token={token} />
        </>
      ) : (
        <p className="text-destructive">{t('invalidResetLink')}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Export it**

Create `client/widgets/reset-password/index.ts`:

```ts
export { ResetPassword } from './ui/ResetPassword';
```

- [ ] **Step 3: Create the page**

Create `client/app/[locale]/reset-password/page.tsx`:

```tsx
import { ResetPassword } from '@/widgets/reset-password';

export default function ResetPasswordPage() {
  return <ResetPassword />;
}
```

- [ ] **Step 4: Update the widgets inventory doc**

In `.claude/rules/widgets.md`, update the "Current widgets" line:

```markdown
`header`, `footer`, `month-table`, `threshold-widget`, `buffer-widget`, `earnings-chart`, `landing`, `dashboard`, `profile`, `onboarding`, `auth-callback`, `contact`, `reset-password`.
```

- [ ] **Step 5: Typecheck and lint**

Run from `client/`:
```
npx tsc --noEmit -p tsconfig.json
npx eslint widgets/reset-password "app/[locale]/reset-password/page.tsx"
```
Expected: no output from either command.

- [ ] **Step 6: Commit**

```bash
git add client/widgets/reset-password/ "client/app/[locale]/reset-password/page.tsx" .claude/rules/widgets.md
git commit -m "feat(client): add /reset-password page"
```

---

### Task 13: i18n — all new translation keys, 4 locales

**Files:**
- Modify: `client/messages/en.json`
- Modify: `client/messages/pl.json`
- Modify: `client/messages/ro.json`
- Modify: `client/messages/uk.json`

**Interfaces:**
- Produces: every `t('...')` key referenced by Tasks 9–12 (`validation.passwordMismatch`, `landing.forgotPassword*`/`backToLogin`, `auth.resetPassword*`/`newPassword`/`confirmPassword`/`invalidResetLink`).

- [ ] **Step 1: `en.json`**

In the `validation` object, add after `"passwordMin"`:

```json
    "passwordMismatch": "Passwords don't match",
```

In the `landing` object, add after `"emailPlaceholder"`:

```json
    "forgotPasswordLink": "Forgot password?",
    "forgotPasswordTitle": "Reset your password",
    "forgotPasswordSubtitle": "Enter your email and we'll send you a reset link",
    "forgotPasswordButton": "Send reset link",
    "forgotPasswordSuccess": "If that email exists, we've sent a reset link",
    "backToLogin": "Back to login",
```

Replace the full `auth` object with:

```json
  "auth": {
    "callbackProcessing": "Signing you in...",
    "callbackError": "Could not complete sign-in. Please try again.",
    "resetPasswordTitle": "Set a new password",
    "resetPasswordSubtitle": "Choose a new password for your account",
    "newPassword": "New password",
    "confirmPassword": "Confirm password",
    "resetPasswordButton": "Save new password",
    "resetPasswordSuccess": "Password changed — you can log in now",
    "resetPasswordError": "This link is invalid or has expired. Request a new one.",
    "invalidResetLink": "This reset link is invalid."
  },
```

- [ ] **Step 2: `pl.json`**

In the `validation` object, add after `"passwordMin"`:

```json
    "passwordMismatch": "Hasła nie są takie same",
```

In the `landing` object, add after `"emailPlaceholder"`:

```json
    "forgotPasswordLink": "Nie pamiętasz hasła?",
    "forgotPasswordTitle": "Zresetuj hasło",
    "forgotPasswordSubtitle": "Podaj swój email, a wyślemy Ci link do resetu hasła",
    "forgotPasswordButton": "Wyślij link resetujący",
    "forgotPasswordSuccess": "Jeśli ten email istnieje, wysłaliśmy link do resetu hasła",
    "backToLogin": "Powrót do logowania",
```

Replace the full `auth` object with:

```json
  "auth": {
    "callbackProcessing": "Logowanie w toku...",
    "callbackError": "Nie udało się zakończyć logowania. Spróbuj ponownie.",
    "resetPasswordTitle": "Ustaw nowe hasło",
    "resetPasswordSubtitle": "Wybierz nowe hasło dla swojego konta",
    "newPassword": "Nowe hasło",
    "confirmPassword": "Potwierdź hasło",
    "resetPasswordButton": "Zapisz nowe hasło",
    "resetPasswordSuccess": "Hasło zmienione — możesz się teraz zalogować",
    "resetPasswordError": "Ten link jest nieprawidłowy lub wygasł. Poproś o nowy.",
    "invalidResetLink": "Ten link do resetu hasła jest nieprawidłowy."
  },
```

- [ ] **Step 3: `ro.json`**

In the `validation` object, add after `"passwordMin"`:

```json
    "passwordMismatch": "Parolele nu coincid",
```

In the `landing` object, add after `"emailPlaceholder"`:

```json
    "forgotPasswordLink": "Ai uitat parola?",
    "forgotPasswordTitle": "Resetează-ți parola",
    "forgotPasswordSubtitle": "Introdu emailul tău și îți vom trimite un link de resetare",
    "forgotPasswordButton": "Trimite linkul de resetare",
    "forgotPasswordSuccess": "Dacă acest email există, am trimis un link de resetare",
    "backToLogin": "Înapoi la autentificare",
```

Replace the full `auth` object with:

```json
  "auth": {
    "callbackProcessing": "Se efectuează conectarea...",
    "callbackError": "Conectarea nu a putut fi finalizată. Încearcă din nou.",
    "resetPasswordTitle": "Setează o parolă nouă",
    "resetPasswordSubtitle": "Alege o parolă nouă pentru contul tău",
    "newPassword": "Parolă nouă",
    "confirmPassword": "Confirmă parola",
    "resetPasswordButton": "Salvează parola nouă",
    "resetPasswordSuccess": "Parolă schimbată — te poți autentifica acum",
    "resetPasswordError": "Acest link este invalid sau a expirat. Solicită unul nou.",
    "invalidResetLink": "Acest link de resetare este invalid."
  },
```

- [ ] **Step 4: `uk.json`**

In the `validation` object, add after `"passwordMin"`:

```json
    "passwordMismatch": "Паролі не збігаються",
```

In the `landing` object, add after `"emailPlaceholder"`:

```json
    "forgotPasswordLink": "Забули пароль?",
    "forgotPasswordTitle": "Скидання пароля",
    "forgotPasswordSubtitle": "Введіть email — ми надішлемо посилання для скидання пароля",
    "forgotPasswordButton": "Надіслати посилання",
    "forgotPasswordSuccess": "Якщо такий email існує, ми надіслали посилання для скидання пароля",
    "backToLogin": "Назад до входу",
```

Replace the full `auth` object with:

```json
  "auth": {
    "callbackProcessing": "Виконується вхід...",
    "callbackError": "Не вдалося завершити вхід. Спробуйте ще раз.",
    "resetPasswordTitle": "Встановлення нового пароля",
    "resetPasswordSubtitle": "Виберіть новий пароль для свого акаунту",
    "newPassword": "Новий пароль",
    "confirmPassword": "Підтвердіть пароль",
    "resetPasswordButton": "Зберегти новий пароль",
    "resetPasswordSuccess": "Пароль змінено — тепер можна увійти",
    "resetPasswordError": "Посилання недійсне або протухло. Запросіть нове.",
    "invalidResetLink": "Це посилання для скидання пароля недійсне."
  },
```

- [ ] **Step 5: Validate all four files parse as JSON**

Run from the repo root:
```
node -e "for (const f of ['en','pl','ro','uk']) { JSON.parse(require('fs').readFileSync('client/messages/'+f+'.json','utf8')); console.log(f, 'OK'); }"
```
Expected: `en OK`, `pl OK`, `ro OK`, `uk OK`.

- [ ] **Step 6: Commit**

```bash
git add client/messages/
git commit -m "feat(client): add i18n keys for password reset"
```

---

### Task 14: Full client test suite + manual end-to-end verification

**Files:** none (verification only).

- [ ] **Step 1: Run the full client test suite**

Run from `client/`:
```
npx vitest run
```
Expected: PASS, all suites green (no regressions in `features/auth-login`).

- [ ] **Step 2: Run the full server test suite**

Run from `server/`:
```
npx jest
```
Expected: PASS, all suites green.

- [ ] **Step 3: Manual end-to-end check**

With both `server` (`npm run start:dev`) and `client` (`npm run dev`) running:

1. Open the app, click "Log in", click "Forgot password?", submit a real local-account email.
2. Confirm a toast appears and the dialog returns to the login tab.
3. Confirm a formatted email actually arrives in that inbox (via `MailerService`/Gmail SMTP) with a "Скинути пароль" button linking to `<CLIENT_URL>/reset-password?uid=...&token=...`.
4. Click the link — confirm `/reset-password` renders the new-password form (not the "invalid link" message).
5. Submit a new password (≥ 8 chars, matching confirm field) — confirm a success toast and redirect to `/`.
6. Log in with the new password — confirm it works.
7. Confirm the previous session (if still open in another tab) is now logged out (refresh should redirect to login, since `refreshTokenHash` was cleared).
8. Visit `/reset-password` with no query params — confirm the "invalid link" message shows instead of the form.
9. Submit "forgot password" for a Google-only account's email — confirm no email arrives, but the UI still shows the same generic success toast.

No commit for this task — it's verification only.
