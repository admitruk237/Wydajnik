import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';
import { CustomBonus } from './entities/custom-bonus.entity';
import { ContractSettingsService } from './services/contract-settings.service';
import { ContractSettingsController } from './controller/contract-settings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ContractSettings, AkordThreshold, CustomBonus])],
  providers: [ContractSettingsService],
  controllers: [ContractSettingsController],
  exports: [ContractSettingsService],
})
export class ContractSettingsModule {}
