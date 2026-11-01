import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';
import { DEFAULT_SETTLEMENT_PERIOD_MONTHS } from './constants/settlement-period.constants';

// 4806 zł is the official 2026 Polish minimum monthly wage (Rozporządzenie
// Rady Ministrów z 11.09.2025, Dz.U. 2025 poz. 1242) — seeded as a helpful
// starting default; the user can (and eventually must) update it themselves
// when the law changes.
const DEFAULT_MINIMUM_WAGE_2026 = 4806;

export function buildDefaultContractSettings(): ContractSettings {
  const settings = new ContractSettings();
  settings.monthlySalary = 0;
  settings.minimumWage = DEFAULT_MINIMUM_WAGE_2026;
  settings.isUnder26 = false;
  settings.ppkEnabled = false;
  settings.elevatedTaxCosts = false;
  settings.settlementPeriodMonths = DEFAULT_SETTLEMENT_PERIOD_MONTHS;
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
