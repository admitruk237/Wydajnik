import { Injectable } from '@nestjs/common';
import { CalculationService } from '../../calculation/services/calculation.service';
import { ContractCalculationService } from '../../calculation/services/contract-calculation.service';
import type { LeaveSummary, MonthlySummary } from '../../calculation/types/calculation.types';
import { calculateNetSalary } from '../../calculation/utils/net-salary.util';
import { roundMoney } from '../../common/utils/round-money.util';
import { sumBy } from '../../common/utils/sum-by.util';
import { ContractSettingsService } from '../../contract-settings/services/contract-settings.service';
import type { UserSettings } from '../../settings/entities/user-settings.entity';
import { SettingsService } from '../../settings/services/settings.service';
import type { MonthResponse } from '../dto';
import type { DerivedEntry } from '../types/entries.types';
import {
  toCalcSettings,
  toContractCalcSettings,
  toContractDailyInput,
  toContractWidgetSettings,
  toDailyInput,
} from '../utils/calculation-input.util';
import { toDayResponse } from '../utils/day-response.util';
import { DayOffWorkService } from './day-off-work.service';
import { DerivedEntriesService } from './derived-entries.service';
import { LeaveSummaryService } from './leave-summary.service';

type AdjustedPay = Pick<MonthlySummary, 'basePay' | 'total'>;

@Injectable()
export class MonthSummaryService {
  constructor(
    private readonly derivedEntriesService: DerivedEntriesService,
    private readonly leaveSummaryService: LeaveSummaryService,
    private readonly dayOffWorkService: DayOffWorkService,
    private readonly calculationService: CalculationService,
    private readonly contractCalculationService: ContractCalculationService,
    private readonly settingsService: SettingsService,
    private readonly contractSettingsService: ContractSettingsService,
  ) {}

  public async getMonth(userId: string, month: string): Promise<MonthResponse> {
    const [entries, userSettings] = await Promise.all([
      this.derivedEntriesService.findMonths(userId, month, month),
      this.settingsService.getForUser(userId),
    ]);
    return userSettings.employmentType === 'umowa_o_prace'
      ? this.buildContractMonth(userId, month, entries)
      : this.buildAgencyMonth(userId, month, entries, userSettings);
  }

  private async buildAgencyMonth(
    userId: string,
    month: string,
    entries: DerivedEntry[],
    userSettings: UserSettings,
  ): Promise<MonthResponse> {
    const calcSettings = toCalcSettings(userSettings);
    const inputs = entries.map(toDailyInput);
    const monthly = this.calculationService.calculateMonthly(inputs, calcSettings);
    const leave = await this.leaveSummaryService.getAgencyLeave(userId, month, userSettings, calcSettings);

    return {
      days: entries.map((entry) =>
        toDayResponse(
          entry,
          this.calculationService.calculateDaily(toDailyInput(entry), calcSettings, monthly.threshold),
        ),
      ),
      monthly: {
        ...monthly,
        ...leave,
        total: roundMoney(monthly.total + leave.leaveSupplement + leave.sickPay),
        dayOffPayoutTotal: 0,
        pendingDayOffPayouts: [],
      },
      widgets: this.calculationService.calculateWidgets(inputs, calcSettings),
    };
  }

  private async buildContractMonth(userId: string, month: string, entries: DerivedEntry[]): Promise<MonthResponse> {
    const settings = await this.contractSettingsService.getForUser(userId);
    const calcSettings = toContractCalcSettings(settings, month);
    const customBonusesTotal = sumBy(settings.customBonuses ?? [], ({ amount }) => Number(amount));
    const inputs = entries.map(toContractDailyInput);
    const monthly = this.contractCalculationService.calculateMonthly(inputs, calcSettings, customBonusesTotal);

    const [leave, payouts, settlementPeriod] = await Promise.all([
      this.leaveSummaryService.getContractLeave(userId, month, settings, customBonusesTotal),
      this.dayOffWorkService.getPayouts(userId, month, calcSettings.monthlySalary),
      this.dayOffWorkService.getSettlementPeriod(userId, month, settings),
    ]);
    const pay = this.adjustContractPay(monthly, leave, payouts.paidTotal);

    return {
      days: entries.map((entry) =>
        toDayResponse(entry, this.contractCalculationService.calculateDaily(toContractDailyInput(entry), calcSettings)),
      ),
      monthly: {
        ...monthly,
        ...leave,
        ...pay,
        netTotal: calculateNetSalary(pay.total, settings, leave.sickPay),
        settlementPeriod,
        dayOffPayoutTotal: payouts.paidTotal,
        pendingDayOffPayouts: payouts.pending,
      },
      widgets: this.calculationService.calculateWidgets(inputs, toContractWidgetSettings(calcSettings)),
    };
  }

  private adjustContractPay(monthly: MonthlySummary, leave: LeaveSummary, dayOffPayoutTotal: number): AdjustedPay {
    const basePay = roundMoney(Math.max(0, monthly.basePay - leave.sickDeduction - leave.forceMajeureDeduction));
    const total = roundMoney(
      monthly.total -
        monthly.basePay +
        basePay +
        leave.leaveSupplement +
        leave.sickPay +
        leave.forceMajeurePay +
        dayOffPayoutTotal,
    );
    return { basePay, total };
  }
}
