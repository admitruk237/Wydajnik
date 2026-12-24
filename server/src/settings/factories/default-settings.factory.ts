import { UserSettings } from '../entities/user-settings.entity';
import { Threshold } from '../entities/threshold.entity';

export function buildDefaultSettings(): UserSettings {
  const settings = new UserSettings();
  settings.productivityMeasure = 'points';
  settings.paymentType = 'per_hour';
  settings.currency = 'PLN';
  settings.nightBonusEnabled = false;
  settings.nightBonusRate = 0;
  settings.housingBonusEnabled = false;
  settings.housingBonusAmount = 0;
  settings.language = 'uk';
  settings.thresholds = [
    { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
    { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
    { level: 3, minValue: 156, maxValue: 999, rate: 33 },
  ].map((threshold) => Object.assign(new Threshold(), threshold));
  return settings;
}
