import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';
import { CustomBonus } from './entities/custom-bonus.entity';
import { UpdateContractSettingsDto } from './dto/update-contract-settings.dto';
import { CreateCustomBonusDto } from './dto/create-custom-bonus.dto';
import { buildDefaultContractSettings } from './default-contract-settings';
import { User } from '../users/entities/user.entity';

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
    if (found) return found;

    // Users who registered before this feature shipped have no row yet.
    // Lazily seed the same defaults a new registration would get.
    const defaults = Object.assign(buildDefaultContractSettings(), {
      user: { id: userId } as User,
    });
    return this.settings.save(defaults);
  }

  async update(
    userId: string,
    dto: UpdateContractSettingsDto,
  ): Promise<ContractSettings> {
    const settings = await this.getForUser(userId);

    if (dto.monthlySalary !== undefined)
      settings.monthlySalary = dto.monthlySalary;
    if (dto.minimumWage !== undefined) settings.minimumWage = dto.minimumWage;
    if (dto.isUnder26 !== undefined) settings.isUnder26 = dto.isUnder26;
    if (dto.ppkEnabled !== undefined) settings.ppkEnabled = dto.ppkEnabled;
    if (dto.elevatedTaxCosts !== undefined)
      settings.elevatedTaxCosts = dto.elevatedTaxCosts;
    if (dto.settlementPeriodMonths !== undefined)
      settings.settlementPeriodMonths = dto.settlementPeriodMonths;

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
