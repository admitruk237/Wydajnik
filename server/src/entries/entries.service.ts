import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { DailyEntry } from './entities/daily-entry.entity';
import { CalculationService } from '../calculation/calculation.service';
import { SettingsService } from '../settings/settings.service';
import { ContractSettingsService } from '../contract-settings/contract-settings.service';
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { AkordThreshold } from '../contract-settings/entities/akord-threshold.entity';
import { UpsertEntryDto } from './dto/upsert-entry.dto';
import { CreateSummaryEntryDto } from './dto/create-summary-entry.dto';
import {
  CalcSettings,
  ContractCalcSettings,
  ContractDailyInput,
  DailyInput,
} from '../calculation/calculation.types';
import { computeShift, computeShiftAgainstPlan, ShiftResult } from './shift-time.util';
import { ScheduleService } from '../schedule/schedule.service';
import type { ScheduleDay } from '../schedule/schedule.types';
import { monthDateRange } from '../common/utils/month-range.util';
import { getSettlementPeriodRange } from '../calculation/settlement-period.util';
import type {
  LeaveSummary,
  SettlementPeriodSummary,
} from '../calculation/calculation.types';
import { getWorkingHoursNorm } from '../calculation/working-hours-norm';
import { calculateNetSalary } from '../calculation/net-salary.util';
import {
  calculateLeavePay,
  computeAverageGross,
  computeVariableRate,
  previousMonths,
  ZERO_LEAVE_SUMMARY,
} from '../calculation/leave-pay.util';
import {
  AVERAGE_GROSS_LOOKBACK_MONTHS,
  VARIABLE_RATE_LOOKBACK_MONTHS,
} from '../calculation/constants/calculation.constants';
import { DEFAULT_LEAVE_HOURS } from '../schedule/constants/schedule.constants';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { Threshold } from '../settings/entities/threshold.entity';

interface DerivedRow {
  entry: DailyEntry;
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
  dayOffHours: number;
  isDayOffWork: boolean;
  scheduledShiftStart: string | null;
  scheduledShiftEnd: string | null;
}

interface ResolvedShift extends ShiftResult {
  dayOffHours: number;
}

interface PastMonthResult {
  hasEntries: boolean;
  total: number;
  variablePay: number;
  hoursWorked: number;
}

const TIME_LENGTH_WITHOUT_SECONDS = 5;

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(DailyEntry)
    private readonly entries: Repository<DailyEntry>,
    private readonly calc: CalculationService,
    private readonly settings: SettingsService,
    private readonly contractSettings: ContractSettingsService,
    private readonly schedule: ScheduleService,
  ) {}

  private toCalcSettings(s: UserSettings): CalcSettings {
    return {
      paymentType: s.paymentType,
      nightBonusEnabled: s.nightBonusEnabled,
      nightBonusRate: Number(s.nightBonusRate),
      housingBonusEnabled: s.housingBonusEnabled,
      housingBonusAmount: Number(s.housingBonusAmount),
      thresholds: (s.thresholds ?? []).map((t: Threshold) => ({
        level: t.level,
        minValue: Number(t.minValue),
        maxValue: Number(t.maxValue),
        rate: Number(t.rate),
      })),
    };
  }

  private toContractCalcSettings(
    s: ContractSettings,
    workingHoursNorm: number,
  ): ContractCalcSettings {
    return {
      monthlySalary: Number(s.monthlySalary),
      minimumWage: Number(s.minimumWage),
      workingHoursNorm,
      akordThresholds: (s.akordThresholds ?? []).map((t: AkordThreshold) => ({
        level: t.level,
        minValue: Number(t.minValue),
        maxValue: Number(t.maxValue),
        rate: Number(t.rate),
      })),
    };
  }

  private toInput(r: DerivedRow): DailyInput {
    return {
      totalValue: Number(r.entry.totalValue),
      hoursWorked: r.hoursWorked,
      nightHours: r.nightHours,
      dayOffHours: r.dayOffHours,
    };
  }

  private toContractInput(r: DerivedRow): ContractDailyInput {
    return {
      ...this.toInput(r),
      overtimeDayHours: r.overtimeDayHours,
      overtimeNightHours: r.overtimeNightHours,
    };
  }

  private resolveShift(
    startTime: string,
    endTime: string,
    plan: ScheduleDay | undefined,
  ): ResolvedShift {
    if (plan?.dayType === 'off') {
      const shift = computeShift(startTime, endTime);
      return {
        ...shift,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        dayOffHours: shift.hoursWorked,
      };
    }
    if (plan?.dayType === 'work' && plan.shiftStart && plan.shiftEnd) {
      return {
        ...computeShiftAgainstPlan(
          startTime,
          endTime,
          plan.shiftStart,
          plan.shiftEnd,
        ),
        dayOffHours: 0,
      };
    }
    return { ...computeShift(startTime, endTime), dayOffHours: 0 };
  }

  private deriveRow(entry: DailyEntry, plan: ScheduleDay | undefined): DerivedRow {
    const scheduledShiftStart = plan?.shiftStart ?? null;
    const scheduledShiftEnd = plan?.shiftEnd ?? null;
    if (!entry.startTime || !entry.endTime) {
      return {
        entry,
        hoursWorked: Number(entry.hoursWorked),
        nightHours: Number(entry.nightHours),
        overtimeDayHours: Number(entry.overtimeDayHours),
        overtimeNightHours: Number(entry.overtimeNightHours),
        dayOffHours: 0,
        isDayOffWork: false,
        scheduledShiftStart,
        scheduledShiftEnd,
      };
    }
    const shift = this.resolveShift(
      entry.startTime.slice(0, TIME_LENGTH_WITHOUT_SECONDS),
      entry.endTime.slice(0, TIME_LENGTH_WITHOUT_SECONDS),
      plan,
    );
    return {
      entry,
      ...shift,
      isDayOffWork: plan?.dayType === 'off',
      scheduledShiftStart,
      scheduledShiftEnd,
    };
  }

  private async loadDerivedRows(
    userId: string,
    start: string,
    end: string,
  ): Promise<DerivedRow[]> {
    const rows = await this.entries.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });
    const plans = await this.schedule.findRange(userId, start, end);
    const planByDate = new Map(plans.map((plan) => [plan.date, plan]));
    return rows.map((row) => this.deriveRow(row, planByDate.get(row.date)));
  }

  private toDayRow(r: DerivedRow) {
    return {
      id: r.entry.id,
      date: r.entry.date,
      totalValue: Number(r.entry.totalValue),
      hoursWorked: r.hoursWorked,
      nightHours: r.nightHours,
      overtimeDayHours: r.overtimeDayHours,
      overtimeNightHours: r.overtimeNightHours,
      startTime: r.entry.startTime
        ? r.entry.startTime.slice(0, TIME_LENGTH_WITHOUT_SECONDS)
        : null,
      endTime: r.entry.endTime
        ? r.entry.endTime.slice(0, TIME_LENGTH_WITHOUT_SECONDS)
        : null,
      isDayOffWork: r.isDayOffWork,
      dayOffHours: r.dayOffHours,
      scheduledShiftStart: r.scheduledShiftStart,
      scheduledShiftEnd: r.scheduledShiftEnd,
    };
  }

  private async buildSettlementPeriod(
    userId: string,
    month: string,
    rawContractSettings: ContractSettings,
  ): Promise<SettlementPeriodSummary> {
    const range = getSettlementPeriodRange(
      month,
      rawContractSettings.settlementPeriodMonths,
    );
    const rows = await this.loadDerivedRows(
      userId,
      monthDateRange(range.startMonth).start,
      monthDateRange(range.endMonth).end,
    );
    const monthlySalary = Number(rawContractSettings.monthlySalary);

    let dayOffHours = 0;
    let dayOffWorkPay = 0;
    for (const periodMonth of range.months) {
      const [year, mon] = periodMonth.split('-').map((n) => parseInt(n, 10));
      const monthDayOffHours = rows
        .filter((r) => r.entry.date.startsWith(periodMonth))
        .reduce((sum, r) => sum + r.dayOffHours, 0);
      const hourlyRate = monthlySalary / getWorkingHoursNorm(year, mon);
      dayOffHours += monthDayOffHours;
      dayOffWorkPay += this.calc.dayOffWorkPay(hourlyRate, monthDayOffHours);
    }

    return {
      startMonth: range.startMonth,
      endMonth: range.endMonth,
      dayOffHours,
      dayOffWorkPay: Math.round((dayOffWorkPay + Number.EPSILON) * 100) / 100,
      payoutAfter: range.payoutAfter,
    };
  }

  private sumLeaveHours(plans: ScheduleDay[], dayType: ScheduleDay['dayType']) {
    return plans
      .filter((plan) => plan.dayType === dayType)
      .reduce((sum, plan) => sum + (plan.leaveHours ?? DEFAULT_LEAVE_HOURS), 0);
  }

  private async loadPastMonthResults(
    userId: string,
    month: string,
    rawContractSettings: ContractSettings,
    customBonusesTotal: number,
  ): Promise<PastMonthResult[]> {
    const pastMonths = previousMonths(month, AVERAGE_GROSS_LOOKBACK_MONTHS);
    const oldest = pastMonths[pastMonths.length - 1];
    const newest = pastMonths[0];
    const rows = await this.loadDerivedRows(
      userId,
      monthDateRange(oldest).start,
      monthDateRange(newest).end,
    );
    return pastMonths.map((pastMonth) => {
      const monthRows = rows.filter((r) => r.entry.date.startsWith(pastMonth));
      if (!monthRows.length) {
        return { total: 0, variablePay: 0, hoursWorked: 0, hasEntries: false };
      }
      const [year, mon] = pastMonth.split('-').map((n) => parseInt(n, 10));
      const summary = this.calc.calculateMonthlyContract(
        monthRows.map((r) => this.toContractInput(r)),
        this.toContractCalcSettings(rawContractSettings, getWorkingHoursNorm(year, mon)),
        customBonusesTotal,
      );
      return {
        total: summary.total,
        variablePay: summary.akordBonus + summary.nightBonus + summary.overtimeBonus,
        hoursWorked: summary.totalHours,
        hasEntries: true,
      };
    });
  }

  private async buildLeaveSummary(
    userId: string,
    month: string,
    plans: ScheduleDay[],
    rawContractSettings: ContractSettings,
    customBonusesTotal: number,
  ): Promise<LeaveSummary> {
    const vacationHours = this.sumLeaveHours(plans, 'vacation');
    const childcareHours = this.sumLeaveHours(plans, 'childcare');
    const sickDays = plans.filter((plan) => plan.dayType === 'sick').length;
    if (!vacationHours && !childcareHours && !sickDays) return ZERO_LEAVE_SUMMARY;

    const monthlySalary = Number(rawContractSettings.monthlySalary);
    const past = await this.loadPastMonthResults(
      userId,
      month,
      rawContractSettings,
      customBonusesTotal,
    );
    return calculateLeavePay({
      vacationHours,
      childcareHours,
      sickDays,
      monthlySalary,
      variableRate: computeVariableRate(past.slice(0, VARIABLE_RATE_LOOKBACK_MONTHS)),
      averageGross: computeAverageGross(
        past.filter((m) => m.hasEntries).map((m) => m.total),
        monthlySalary,
      ),
    });
  }

  async getMonth(userId: string, month: string) {
    const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
    const { start, end } = monthDateRange(month);

    const rows = await this.loadDerivedRows(userId, start, end);

    const userSettings = await this.settings.getForUser(userId);

    if (userSettings.employmentType === 'umowa_o_prace') {
      const rawContractSettings = await this.contractSettings.getForUser(userId);
      const workingHoursNorm = getWorkingHoursNorm(year, mon);
      const contractSettings = this.toContractCalcSettings(
        rawContractSettings,
        workingHoursNorm,
      );
      const customBonusesTotal = (rawContractSettings.customBonuses ?? []).reduce(
        (sum, b) => sum + Number(b.amount),
        0,
      );
      const inputs = rows.map((r) => this.toContractInput(r));

      const monthly = this.calc.calculateMonthlyContract(
        inputs,
        contractSettings,
        customBonusesTotal,
      );
      const plans = await this.schedule.findRange(userId, start, end);
      const leave = await this.buildLeaveSummary(
        userId,
        month,
        plans,
        rawContractSettings,
        customBonusesTotal,
      );
      const total =
        Math.round(
          (monthly.total + leave.leaveSupplement + leave.sickPay - leave.sickDeduction +
            Number.EPSILON) *
            100,
        ) / 100;
      const netTotal = calculateNetSalary(total, {
        isUnder26: rawContractSettings.isUnder26,
        ppkEnabled: rawContractSettings.ppkEnabled,
        elevatedTaxCosts: rawContractSettings.elevatedTaxCosts,
      });

      const settlementPeriod = await this.buildSettlementPeriod(
        userId,
        month,
        rawContractSettings,
      );

      return {
        days: rows.map((row) => ({
          ...this.toDayRow(row),
          result: this.calc.calculateDailyContract(
            this.toContractInput(row),
            contractSettings,
          ),
        })),
        monthly: { ...monthly, ...leave, total, netTotal, settlementPeriod },
        widgets: this.calc.calculateWidgets(
          inputs,
          {
            paymentType: 'per_package',
            nightBonusEnabled: false,
            nightBonusRate: 0,
            housingBonusEnabled: false,
            housingBonusAmount: 0,
            thresholds: contractSettings.akordThresholds,
          },
        ),
      };
    }

    const settings = this.toCalcSettings(userSettings);
    const inputs = rows.map((r) => this.toInput(r));

    return {
      days: rows.map((row) => ({
        ...this.toDayRow(row),
        result: this.calc.calculateDaily(this.toInput(row), settings),
      })),
      monthly: this.calc.calculateMonthly(inputs, settings),
      widgets: this.calc.calculateWidgets(inputs, settings),
    };
  }

  async upsert(userId: string, dto: UpsertEntryDto) {
    const plan = (await this.schedule.findByDate(userId, dto.date)) ?? undefined;
    const { hoursWorked, nightHours, overtimeDayHours, overtimeNightHours } =
      this.resolveShift(dto.startTime, dto.endTime, plan);

    const existing = await this.entries.findOne({
      where: { user: { id: userId }, date: dto.date },
    });
    const entity =
      existing ?? this.entries.create({ user: { id: userId }, date: dto.date });
    entity.totalValue = dto.totalValue;
    entity.startTime = dto.startTime;
    entity.endTime = dto.endTime;
    entity.hoursWorked = hoursWorked;
    entity.nightHours = nightHours;
    entity.overtimeDayHours = overtimeDayHours;
    entity.overtimeNightHours = overtimeNightHours;
    return this.entries.save(entity);
  }

  async createSummary(userId: string, dto: CreateSummaryEntryDto) {
    if (dto.nightHours > dto.hoursWorked) {
      throw new BadRequestException('nightHours cannot exceed hoursWorked');
    }

    const month = new Date().toISOString().slice(0, 7);
    const date = await this.resolveSummaryDate(userId, month);

    const existing = await this.entries.findOne({
      where: { user: { id: userId }, date },
    });
    const entity = existing ?? this.entries.create({ user: { id: userId }, date });
    entity.totalValue = dto.totalValue;
    entity.hoursWorked = dto.hoursWorked;
    entity.nightHours = dto.nightHours;
    entity.overtimeDayHours = 0;
    entity.overtimeNightHours = 0;
    entity.startTime = null;
    entity.endTime = null;
    return this.entries.save(entity);
  }

  private async resolveSummaryDate(userId: string, month: string): Promise<string> {
    const { start, end } = monthDateRange(month);

    const rows = await this.entries.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });

    const earliestReal = rows.find((r) => r.startTime !== null)?.date;
    // With no real entries yet (fresh account), anchor two days back instead
    // of one: the "Add entry" button's own date picker defaults to
    // yesterday (see `defaultDate()` in entry-form), so anchoring the
    // summary there too means the very next entry the user adds collides
    // with this row's date and silently overwrites it via upsert.
    const referenceDate = earliestReal ?? this.dayBefore(new Date().toISOString().slice(0, 10));

    let candidate = this.dayBefore(referenceDate);
    // Walk backward past any REAL (non-summary) entry already sitting on the
    // candidate date — checked directly against the DB (not just this
    // month's rows) since the candidate can cross a month boundary, and
    // never silently overwrite a normal day's data.
    while (true) {
      const occupant = await this.entries.findOne({
        where: { user: { id: userId }, date: candidate },
      });
      if (!occupant || occupant.startTime === null) return candidate;
      candidate = this.dayBefore(candidate);
    }
  }

  private dayBefore(date: string): string {
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }

  async remove(userId: string, id: string) {
    const entry = await this.entries.findOne({
      where: { id, user: { id: userId } },
    });
    if (!entry) throw new NotFoundException('Entry not found');
    await this.entries.remove(entry);
  }
}
