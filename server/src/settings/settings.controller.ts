import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { UsersService } from '../users/users.service';
import { SETTINGS_ROUTES } from './constants/settings.routes';

// Protected by the global JwtAuthGuard (see app.module.ts) — no @UseGuards needed here.
@Controller(SETTINGS_ROUTES.ROOT)
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly users: UsersService,
  ) {}

  @Get()
  get(@CurrentUser() user: JwtUser) {
    return this.settings.getForUser(user.userId);
  }

  @Put()
  update(@CurrentUser() user: JwtUser, @Body() dto: UpdateSettingsDto) {
    return this.settings.update(user.userId, dto);
  }

  @Post(SETTINGS_ROUTES.COMPLETE_ONBOARDING)
  @HttpCode(200)
  async completeOnboarding(@CurrentUser() user: JwtUser) {
    await this.users.markOnboarded(user.userId);
    return { onboardingCompleted: true };
  }
}
