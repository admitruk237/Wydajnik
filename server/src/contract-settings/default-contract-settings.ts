import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';

export function buildDefaultContractSettings(): ContractSettings {
  const settings = new ContractSettings();
  settings.grossRate = 0;
  settings.nightBonusRate = 0;
  settings.overtimeDayRate = 0;
  settings.overtimeNightRate = 0;
  settings.akordThresholds = [
    { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
    { level: 2, minValue: 100, maxValue: 109.99, rate: 0.03 },
    { level: 3, minValue: 110, maxValue: 119.99, rate: 0.04 },
    { level: 4, minValue: 120, maxValue: 129.99, rate: 0.046 },
    { level: 5, minValue: 130, maxValue: 139.99, rate: 0.054 },
    { level: 6, minValue: 140, maxValue: 149.99, rate: 0.059 },
    { level: 7, minValue: 150, maxValue: 164.99, rate: 0.0595 },
    { level: 8, minValue: 165, maxValue: 179.99, rate: 0.0607 },
    { level: 9, minValue: 180, maxValue: 999999, rate: 0.0616 },
  ].map((t) => Object.assign(new AkordThreshold(), t));
  settings.customBonuses = [];
  return settings;
}
