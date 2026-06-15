import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get(@CurrentUser() user: JwtUser) {
    return this.settings.getForUser(user.userId);
  }

  @Put()
  update(@CurrentUser() user: JwtUser, @Body() dto: UpdateSettingsDto) {
    return this.settings.update(user.userId, dto);
  }
}
