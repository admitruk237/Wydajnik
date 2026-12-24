import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { assignDefined } from '../../common/utils/assign-defined.util';
import { CONTRACT_SETTINGS_ERRORS } from '../constants/contract-settings.constants';
import type { CreateCustomBonusBody, UpdateContractSettingsBody } from '../dto';
import { AkordThreshold } from '../entities/akord-threshold.entity';
import { ContractSettings } from '../entities/contract-settings.entity';
import { CustomBonus } from '../entities/custom-bonus.entity';
import { buildDefaultContractSettings } from '../factories/default-contract-settings.factory';

@Injectable()
export class ContractSettingsService {
  constructor(
    @InjectRepository(ContractSettings) private readonly settings: Repository<ContractSettings>,
    @InjectRepository(CustomBonus) private readonly bonuses: Repository<CustomBonus>,
  ) {}

  public async getForUser(userId: string): Promise<ContractSettings> {
    const settings = await this.settings.findOne({
      where: { user: { id: userId } },
      relations: ['akordThresholds', 'customBonuses'],
    });
    return settings ?? this.createDefaults(userId);
  }

  public async update(
    userId: string,
    { akordThresholds, ...changes }: UpdateContractSettingsBody,
  ): Promise<ContractSettings> {
    const settings = await this.getForUser(userId);
    assignDefined(settings, {
      ...changes,
      akordThresholds: akordThresholds?.map((threshold) => Object.assign(new AkordThreshold(), threshold)),
    });
    return this.settings.save(settings);
  }

  public async addBonus(userId: string, { name, amount }: CreateCustomBonusBody): Promise<CustomBonus> {
    const { id } = await this.getForUser(userId);
    return this.bonuses.save(this.bonuses.create({ contractSettings: { id }, name, amount }));
  }

  public async removeBonus(userId: string, bonusId: string): Promise<void> {
    const { id } = await this.getForUser(userId);
    const bonus = await this.bonuses.findOne({ where: { id: bonusId, contractSettings: { id } } });
    if (!bonus) throw new NotFoundException(CONTRACT_SETTINGS_ERRORS.BONUS_NOT_FOUND);
    await this.bonuses.remove(bonus);
  }

  private createDefaults(userId: string): Promise<ContractSettings> {
    return this.settings.save(Object.assign(buildDefaultContractSettings(), { user: { id: userId } }));
  }
}
