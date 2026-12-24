import { AkordThreshold } from '../contract-settings/entities/akord-threshold.entity';
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { CustomBonus } from '../contract-settings/entities/custom-bonus.entity';
import { DailyEntry } from '../entries/entities/daily-entry.entity';
import { ScheduleDayEntity } from '../schedule/entities/schedule-day.entity';
import { Threshold } from '../settings/entities/threshold.entity';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { User } from '../users/entities/user.entity';

export const DATABASE_ENTITIES = [
  User,
  UserSettings,
  Threshold,
  DailyEntry,
  ContractSettings,
  AkordThreshold,
  CustomBonus,
  ScheduleDayEntity,
];
