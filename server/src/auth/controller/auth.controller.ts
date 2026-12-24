import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res, UseFilters, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { primaryClientUrl } from '../../common/config/client-url.config';
import { AUTH_ATTEMPT_THROTTLE, EMAIL_SENDING_THROTTLE } from '../../common/constants/throttle.constants';
import { CurrentUser, type JwtUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { CLIENT_AUTH_CALLBACK_PATH } from '../constants/auth.constants';
import { AUTH_ROUTES } from '../constants/auth.routes';
import { ForgotPasswordBody, LoginBody, RegisterBody, ResetPasswordBody } from '../dto';
import { GoogleAuthFailureFilter } from '../filters/google-auth-failure.filter';
import { GoogleAuthGuard } from '../guards/google-auth.guard';
import { JwtRefreshGuard } from '../guards/jwt-refresh.guard';
import { AuthCookieService } from '../services/auth-cookie.service';
import { AuthService } from '../services/auth.service';
import { PasswordResetService } from '../services/password-reset.service';
import { TokenService } from '../services/token.service';
import type { RefreshJwtUser, TokenOwner } from '../types/auth.types';

@Controller(AUTH_ROUTES.ROOT)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenService: TokenService,
    private readonly passwordResetService: PasswordResetService,
    private readonly authCookieService: AuthCookieService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @Post(AUTH_ROUTES.REGISTER)
  public async register(@Body() body: RegisterBody, @Res({ passthrough: true }) res: Response): Promise<void> {
    this.authCookieService.set(res, await this.authService.register(body));
  }

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post(AUTH_ROUTES.LOGIN)
  public async login(@Body() body: LoginBody, @Res({ passthrough: true }) res: Response): Promise<void> {
    this.authCookieService.set(res, await this.authService.login(body));
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post(AUTH_ROUTES.REFRESH)
  public async refresh(@CurrentUser() user: RefreshJwtUser, @Res({ passthrough: true }) res: Response): Promise<void> {
    this.authCookieService.set(res, await this.authService.refresh(user.userId, user.refreshToken));
  }

  @HttpCode(HttpStatus.OK)
  @Post(AUTH_ROUTES.LOGOUT)
  public async logout(@CurrentUser() user: JwtUser, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.tokenService.revokeFor(user.userId);
    this.authCookieService.clear(res);
  }

  @Get(AUTH_ROUTES.ME)
  public me(@CurrentUser() user: JwtUser): JwtUser {
    return user;
  }

  @Public()
  @Throttle(EMAIL_SENDING_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post(AUTH_ROUTES.FORGOT_PASSWORD)
  public async forgotPassword(@Body() { email }: ForgotPasswordBody): Promise<void> {
    await this.passwordResetService.requestReset(email);
  }

  @Public()
  @Throttle(EMAIL_SENDING_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post(AUTH_ROUTES.RESET_PASSWORD)
  public async resetPassword(@Body() body: ResetPasswordBody): Promise<void> {
    await this.passwordResetService.resetPassword(body);
  }

  @Public()
  @UseGuards(GoogleAuthGuard)
  @Get(AUTH_ROUTES.GOOGLE)
  public redirectToGoogle(): void {}

  @Public()
  @UseFilters(GoogleAuthFailureFilter)
  @UseGuards(GoogleAuthGuard)
  @Get(AUTH_ROUTES.GOOGLE_CALLBACK)
  public async googleCallback(@CurrentUser() user: TokenOwner, @Res() res: Response): Promise<void> {
    this.authCookieService.set(res, await this.tokenService.issueFor(user));
    res.redirect(`${primaryClientUrl(this.config)}${CLIENT_AUTH_CALLBACK_PATH}`);
  }
}
