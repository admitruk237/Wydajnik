import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';
import { CurrentUser, type JwtUser } from '../../common/decorators/current-user.decorator';
import { UuidIdParam } from '../../common/dto';
import { CONTRACT_SETTINGS_ROUTES } from '../constants/contract-settings.routes';
import { CreateCustomBonusBody, UpdateContractSettingsBody } from '../dto';
import type { ContractSettings } from '../entities/contract-settings.entity';
import type { CustomBonus } from '../entities/custom-bonus.entity';
import { ContractSettingsService } from '../services/contract-settings.service';

@Controller(CONTRACT_SETTINGS_ROUTES.ROOT)
export class ContractSettingsController {
  constructor(private readonly contractSettingsService: ContractSettingsService) {}

  @Get()
  public get(@CurrentUser() { userId }: JwtUser): Promise<ContractSettings> {
    return this.contractSettingsService.getForUser(userId);
  }

  @Put()
  public update(
    @CurrentUser() { userId }: JwtUser,
    @Body() body: UpdateContractSettingsBody,
  ): Promise<ContractSettings> {
    return this.contractSettingsService.update(userId, body);
  }

  @Post(CONTRACT_SETTINGS_ROUTES.BONUSES)
  public addBonus(@CurrentUser() { userId }: JwtUser, @Body() body: CreateCustomBonusBody): Promise<CustomBonus> {
    return this.contractSettingsService.addBonus(userId, body);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(CONTRACT_SETTINGS_ROUTES.BONUS_BY_ID)
  public async removeBonus(@CurrentUser() { userId }: JwtUser, @Param() { id }: UuidIdParam): Promise<void> {
    await this.contractSettingsService.removeBonus(userId, id);
  }
}
