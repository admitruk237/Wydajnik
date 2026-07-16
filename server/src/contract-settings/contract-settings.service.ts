import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';
import { CustomBonus } from './entities/custom-bonus.entity';
import { UpdateContractSettingsDto } from './dto/update-contract-settings.dto';
import { CreateCustomBonusDto } from './dto/create-custom-bonus.dto';

@Injectable()
export class ContractSettingsService {
  constructor(
    @InjectRepository(ContractSettings)
    private readonly settings: Repository<ContractSettings>,
    @InjectRepository(CustomBonus)
    private readonly bonuses: Repository<CustomBonus>,
  ) {}

  async getForUser(userId: string): Promise<ContractSettings> {
    const found = await this.settings.findOne({
      where: { user: { id: userId } },
      relations: ['akordThresholds', 'customBonuses'],
    });
    if (!found) throw new NotFoundException('Contract settings not found');
    return found;
  }

  async update(
    userId: string,
    dto: UpdateContractSettingsDto,
  ): Promise<ContractSettings> {
    const settings = await this.getForUser(userId);

    if (dto.grossRate !== undefined) settings.grossRate = dto.grossRate;
    if (dto.nightBonusRate !== undefined)
      settings.nightBonusRate = dto.nightBonusRate;
    if (dto.overtimeDayRate !== undefined)
      settings.overtimeDayRate = dto.overtimeDayRate;
    if (dto.overtimeNightRate !== undefined)
      settings.overtimeNightRate = dto.overtimeNightRate;

    if (dto.akordThresholds !== undefined) {
      settings.akordThresholds = dto.akordThresholds.map((t) =>
        Object.assign(new AkordThreshold(), t),
      );
    }

    return this.settings.save(settings);
  }

  async addBonus(
    userId: string,
    dto: CreateCustomBonusDto,
  ): Promise<CustomBonus> {
    const settings = await this.getForUser(userId);
    const bonus = this.bonuses.create({
      contractSettings: { id: settings.id } as ContractSettings,
      name: dto.name,
      amount: dto.amount,
    });
    return this.bonuses.save(bonus);
  }

  async removeBonus(userId: string, bonusId: string): Promise<void> {
    const settings = await this.getForUser(userId);
    const bonus = await this.bonuses.findOne({
      where: { id: bonusId, contractSettings: { id: settings.id } },
    });
    if (!bonus) throw new NotFoundException('Bonus not found');
    await this.bonuses.remove(bonus);
  }
}
