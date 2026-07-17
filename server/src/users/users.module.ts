import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { AkordThreshold } from '../contract-settings/entities/akord-threshold.entity';
import { CustomBonus } from '../contract-settings/entities/custom-bonus.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, ContractSettings, AkordThreshold, CustomBonus])],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
