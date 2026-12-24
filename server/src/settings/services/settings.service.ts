import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { assignDefined } from '../../common/utils/assign-defined.util';
import { SETTINGS_ERRORS } from '../constants/settings.constants';
import type { UpdateSettingsBody } from '../dto';
import { Threshold } from '../entities/threshold.entity';
import { UserSettings } from '../entities/user-settings.entity';

@Injectable()
export class SettingsService {
  constructor(@InjectRepository(UserSettings) private readonly settings: Repository<UserSettings>) {}

  public async getForUser(userId: string): Promise<UserSettings> {
    const settings = await this.settings.findOne({
      where: { user: { id: userId } },
      relations: ['thresholds'],
    });
    if (!settings) throw new NotFoundException(SETTINGS_ERRORS.NOT_FOUND);
    return settings;
  }

  public async update(userId: string, { thresholds, ...changes }: UpdateSettingsBody): Promise<UserSettings> {
    const settings = await this.getForUser(userId);
    assignDefined(settings, {
      ...changes,
      thresholds: thresholds?.map((threshold) => Object.assign(new Threshold(), threshold)),
    });
    return this.settings.save(settings);
  }
}
