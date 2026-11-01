import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
  UseFilters,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { GoogleAuthFailureFilter } from './google-auth-failure.filter';
import { DEFAULT_CLIENT_URL } from './constants/auth.constants';
import type { TokenPair } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtRefreshGuard } from './guard/jwt-refresh.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { AUTH_ROUTES } from './constants/auth.routes';
import { cookieConfig } from '../common/config/cookie.config';

const AUTH_ATTEMPT_THROTTLE = { default: { limit: 5, ttl: 60_000 } };
const PASSWORD_RESET_THROTTLE = { default: { limit: 3, ttl: 60_000 } };

@Controller(AUTH_ROUTES.ROOT)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private setAuthCookies(res: Response, tokens: TokenPair): void {
    const cookies = cookieConfig(this.config);
    res.cookie(cookies.access.name, tokens.accessToken, cookies.access);
    res.cookie(cookies.refresh.name, tokens.refreshToken, cookies.refresh);
  }

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @Post(AUTH_ROUTES.REGISTER)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const tokens = await this.auth.register(dto);
    this.setAuthCookies(res, tokens);
  }

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @HttpCode(200)
  @Post(AUTH_ROUTES.LOGIN)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const tokens = await this.auth.login(dto);
    this.setAuthCookies(res, tokens);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post(AUTH_ROUTES.REFRESH)
  async refresh(
    @CurrentUser() user: JwtUser & { refreshToken: string },
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const tokens = await this.auth.refresh(user.userId, user.refreshToken);
    this.setAuthCookies(res, tokens);
  }

  @HttpCode(200)
  @Post(AUTH_ROUTES.LOGOUT)
  async logout(
    @CurrentUser() user: JwtUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(user.userId);
    const cookies = cookieConfig(this.config);
    const { name: _accessName, maxAge: _accessMaxAge, ...accessClearOpts } = cookies.access;
    const { name: _refreshName, maxAge: _refreshMaxAge, ...refreshClearOpts } = cookies.refresh;
    res.clearCookie(cookies.access.name, accessClearOpts);
    res.clearCookie(cookies.refresh.name, refreshClearOpts);
  }

  @Get(AUTH_ROUTES.ME)
  me(@CurrentUser() user: JwtUser) {
    return user;
  }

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

  // --- Google OAuth ---
  @Public()
  @UseGuards(AuthGuard('google'))
  @Get(AUTH_ROUTES.GOOGLE)
  googleAuth() {
    // Passport redirects to Google
  }

  @Public()
  @UseFilters(GoogleAuthFailureFilter)
  @UseGuards(AuthGuard('google'))
  @Get(AUTH_ROUTES.GOOGLE_CALLBACK)
  async googleCallback(@Req() req: any, @Res() res: Response) {
    const tokens = await this.auth.issueFor(req.user);
    this.redirectAfterAuth(res, tokens);
  }

  private redirectAfterAuth(res: Response, tokens: TokenPair): void {
    this.setAuthCookies(res, tokens);
    const clientUrl = this.config.get<string>('CLIENT_URL', DEFAULT_CLIENT_URL);
    res.redirect(`${clientUrl}/auth/callback`);
  }
}
