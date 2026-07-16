import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { ContractSettingsService } from './contract-settings.service';
import { UpdateContractSettingsDto } from './dto/update-contract-settings.dto';
import { CreateCustomBonusDto } from './dto/create-custom-bonus.dto';
import { CONTRACT_SETTINGS_ROUTES } from './constants/contract-settings.routes';

// Protected by the global JwtAuthGuard (see app.module.ts) — no @UseGuards needed here.
@Controller(CONTRACT_SETTINGS_ROUTES.ROOT)
export class ContractSettingsController {
  constructor(private readonly settings: ContractSettingsService) {}

  @Get()
  get(@CurrentUser() user: JwtUser) {
    return this.settings.getForUser(user.userId);
  }

  @Put()
  update(@CurrentUser() user: JwtUser, @Body() dto: UpdateContractSettingsDto) {
    return this.settings.update(user.userId, dto);
  }

  @Post(CONTRACT_SETTINGS_ROUTES.BONUSES)
  addBonus(@CurrentUser() user: JwtUser, @Body() dto: CreateCustomBonusDto) {
    return this.settings.addBonus(user.userId, dto);
  }

  @Delete(CONTRACT_SETTINGS_ROUTES.BONUS_BY_ID)
  @HttpCode(204)
  removeBonus(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.settings.removeBonus(user.userId, id);
  }
}
