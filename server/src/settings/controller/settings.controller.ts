import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
import { CurrentUser, type JwtUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from '../../users/services/users.service';
import { SETTINGS_ROUTES } from '../constants/settings.routes';
import { UpdateSettingsBody, type CompleteOnboardingResponse } from '../dto';
import type { UserSettings } from '../entities/user-settings.entity';
import { SettingsService } from '../services/settings.service';

@Controller(SETTINGS_ROUTES.ROOT)
export class SettingsController {
  constructor(
    private readonly settingsService: SettingsService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  public get(@CurrentUser() { userId }: JwtUser): Promise<UserSettings> {
    return this.settingsService.getForUser(userId);
  }

  @Put()
  public update(@CurrentUser() { userId }: JwtUser, @Body() body: UpdateSettingsBody): Promise<UserSettings> {
    return this.settingsService.update(userId, body);
  }

  @HttpCode(HttpStatus.OK)
  @Post(SETTINGS_ROUTES.COMPLETE_ONBOARDING)
  public async completeOnboarding(@CurrentUser() { userId }: JwtUser): Promise<CompleteOnboardingResponse> {
    await this.usersService.markOnboarded(userId);
    return { onboardingCompleted: true };
  }
}
