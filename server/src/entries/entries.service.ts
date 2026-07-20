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
import { computeShift } from './shift-time.util';
import { getWorkingHoursNorm } from '../calculation/working-hours-norm';
import { calculateNetSalary } from '../calculation/net-salary.util';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { Threshold } from '../settings/entities/threshold.entity';

interface MonthDateRange {
  start: string;
  end: string;
}

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(DailyEntry)
    private readonly entries: Repository<DailyEntry>,
    private readonly calc: CalculationService,
    private readonly settings: SettingsService,
    private readonly contractSettings: ContractSettingsService,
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

  private toInput(e: DailyEntry): DailyInput {
    return {
      totalValue: Number(e.totalValue),
      hoursWorked: Number(e.hoursWorked),
      nightHours: Number(e.nightHours),
    };
  }

  private toContractInput(e: DailyEntry): ContractDailyInput {
    return {
      totalValue: Number(e.totalValue),
      hoursWorked: Number(e.hoursWorked),
      nightHours: Number(e.nightHours),
      overtimeDayHours: Number(e.overtimeDayHours),
      overtimeNightHours: Number(e.overtimeNightHours),
    };
  }

  private monthDateRange(month: string): MonthDateRange {
    const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
    const start = `${year}-${String(mon).padStart(2, '0')}-01`;
    const endDate = new Date(year, mon, 0).getDate();
    const end = `${year}-${String(mon).padStart(2, '0')}-${String(endDate).padStart(2, '0')}`;
    return { start, end };
  }

  async getMonth(userId: string, month: string) {
    const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
    const { start, end } = this.monthDateRange(month);

    const rows = await this.entries.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });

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
      const netTotal = calculateNetSalary(monthly.total, {
        isUnder26: rawContractSettings.isUnder26,
        ppkEnabled: rawContractSettings.ppkEnabled,
      });

      return {
        days: rows.map((row) => ({
          id: row.id,
          date: row.date,
          totalValue: Number(row.totalValue),
          hoursWorked: Number(row.hoursWorked),
          nightHours: Number(row.nightHours),
          overtimeDayHours: Number(row.overtimeDayHours),
          overtimeNightHours: Number(row.overtimeNightHours),
          startTime: row.startTime ? row.startTime.slice(0, 5) : null,
          endTime: row.endTime ? row.endTime.slice(0, 5) : null,
          result: this.calc.calculateDailyContract(
            this.toContractInput(row),
            contractSettings,
          ),
        })),
        monthly: { ...monthly, netTotal },
        widgets: this.calc.calculateWidgets(
          inputs.map((i) => ({
            totalValue: i.totalValue,
            hoursWorked: i.hoursWorked,
            nightHours: i.nightHours,
          })),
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
        id: row.id,
        date: row.date,
        totalValue: Number(row.totalValue),
        hoursWorked: Number(row.hoursWorked),
        nightHours: Number(row.nightHours),
        overtimeDayHours: Number(row.overtimeDayHours),
        overtimeNightHours: Number(row.overtimeNightHours),
        startTime: row.startTime ? row.startTime.slice(0, 5) : null,
        endTime: row.endTime ? row.endTime.slice(0, 5) : null,
        result: this.calc.calculateDaily(this.toInput(row), settings),
      })),
      monthly: this.calc.calculateMonthly(inputs, settings),
      widgets: this.calc.calculateWidgets(inputs, settings),
    };
  }

  async upsert(userId: string, dto: UpsertEntryDto) {
    const { hoursWorked, nightHours, overtimeDayHours, overtimeNightHours } =
      computeShift(dto.startTime, dto.endTime);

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
    const { start, end } = this.monthDateRange(month);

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
