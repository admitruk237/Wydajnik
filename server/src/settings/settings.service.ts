import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSettings } from './entities/user-settings.entity';
import { Threshold } from './entities/threshold.entity';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(UserSettings)
    private readonly settings: Repository<UserSettings>,
  ) {}

  async getForUser(userId: string): Promise<UserSettings> {
    const found = await this.settings.findOne({
      where: { user: { id: userId } },
      relations: ['thresholds'],
    });
    if (!found) throw new NotFoundException('Settings not found');
    return found;
  }

  async update(
    userId: string,
    dto: UpdateSettingsDto,
  ): Promise<UserSettings> {
    const settings = await this.getForUser(userId);

    if (dto.productivityMeasure !== undefined)
      settings.productivityMeasure = dto.productivityMeasure;
    if (dto.paymentType !== undefined) settings.paymentType = dto.paymentType;
    if (dto.nightBonusEnabled !== undefined)
      settings.nightBonusEnabled = dto.nightBonusEnabled;
    if (dto.nightBonusRate !== undefined)
      settings.nightBonusRate = dto.nightBonusRate;
    if (dto.housingBonusEnabled !== undefined)
      settings.housingBonusEnabled = dto.housingBonusEnabled;
    if (dto.housingBonusAmount !== undefined)
      settings.housingBonusAmount = dto.housingBonusAmount;
    if (dto.agencyPaysVacation !== undefined)
      settings.agencyPaysVacation = dto.agencyPaysVacation;
    if (dto.vacationHourlyRate !== undefined)
      settings.vacationHourlyRate = dto.vacationHourlyRate;
    if (dto.agencyPaysSickLeave !== undefined)
      settings.agencyPaysSickLeave = dto.agencyPaysSickLeave;
    if (dto.sickLeavePercent !== undefined)
      settings.sickLeavePercent = dto.sickLeavePercent;
    if (dto.language !== undefined) settings.language = dto.language;
    if (dto.currency !== undefined) settings.currency = dto.currency;
    if (dto.employmentType !== undefined)
      settings.employmentType = dto.employmentType;

    if (dto.thresholds !== undefined) {
      settings.thresholds = dto.thresholds.map((t) =>
        Object.assign(new Threshold(), t),
      );
    }

    return this.settings.save(settings);
  }
}
