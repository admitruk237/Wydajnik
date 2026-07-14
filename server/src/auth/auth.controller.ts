import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtRefreshGuard } from './guard/jwt-refresh.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { AUTH_ROUTES } from './constants/auth.routes';

const AUTH_ATTEMPT_THROTTLE = { default: { limit: 5, ttl: 60_000 } };

@Controller(AUTH_ROUTES.ROOT)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @Post(AUTH_ROUTES.REGISTER)
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @HttpCode(200)
  @Post(AUTH_ROUTES.LOGIN)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post(AUTH_ROUTES.REFRESH)
  refresh(@CurrentUser() user: JwtUser & { refreshToken: string }) {
    return this.auth.refresh(user.userId, user.refreshToken);
  }

  @HttpCode(200)
  @Post(AUTH_ROUTES.LOGOUT)
  logout(@CurrentUser() user: JwtUser) {
    return this.auth.logout(user.userId);
  }

  @Get(AUTH_ROUTES.ME)
  me(@CurrentUser() user: JwtUser) {
    return user;
  }

  // --- Google OAuth ---
  @Public()
  @UseGuards(AuthGuard('google'))
  @Get(AUTH_ROUTES.GOOGLE)
  googleAuth() {
    // Passport redirects to Google
  }

  @Public()
  @UseGuards(AuthGuard('google'))
  @Get(AUTH_ROUTES.GOOGLE_CALLBACK)
  async googleCallback(@Req() req: any, @Res() res: Response) {
    const tokens = await this.auth.issueFor(req.user);
    this.redirectWithTokens(res, tokens);
  }

  // --- Facebook OAuth ---
  @Public()
  @UseGuards(AuthGuard('facebook'))
  @Get(AUTH_ROUTES.FACEBOOK)
  facebookAuth() {
    // Passport redirects to Facebook
  }

  @Public()
  @UseGuards(AuthGuard('facebook'))
  @Get(AUTH_ROUTES.FACEBOOK_CALLBACK)
  async facebookCallback(@Req() req: any, @Res() res: Response) {
    const tokens = await this.auth.issueFor(req.user);
    this.redirectWithTokens(res, tokens);
  }

  private redirectWithTokens(
    res: Response,
    tokens: { accessToken: string; refreshToken: string },
  ) {
    const clientUrl = this.config.get<string>(
      'CLIENT_URL',
      'http://localhost:3000',
    );
    res.redirect(
      `${clientUrl}/auth/callback?access=${tokens.accessToken}&refresh=${tokens.refreshToken}`,
    );
  }
}
