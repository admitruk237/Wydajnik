import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { DailyEntry } from './entities/daily-entry.entity';
import { CalculationService } from '../calculation/calculation.service';
import { SettingsService } from '../settings/settings.service';
import { ContractSettingsService } from '../contract-settings/contract-settings.service';
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { UpsertEntryDto } from './dto/upsert-entry.dto';
import {
  CalcSettings,
  ContractCalcSettings,
  ContractDailyInput,
  DailyInput,
} from '../calculation/calculation.types';
import { computeShift } from './shift-time.util';
import { getWorkingHoursNorm } from '../calculation/working-hours-norm';
import { calculateNetSalary } from '../calculation/net-salary.util';

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(DailyEntry)
    private readonly entries: Repository<DailyEntry>,
    private readonly calc: CalculationService,
    private readonly settings: SettingsService,
    private readonly contractSettings: ContractSettingsService,
  ) {}

  private toCalcSettings(s: any): CalcSettings {
    return {
      paymentType: s.paymentType,
      nightBonusEnabled: s.nightBonusEnabled,
      nightBonusRate: Number(s.nightBonusRate),
      housingBonusEnabled: s.housingBonusEnabled,
      housingBonusAmount: Number(s.housingBonusAmount),
      thresholds: (s.thresholds ?? []).map((t: any) => ({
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
      akordThresholds: (s.akordThresholds ?? []).map((t: any) => ({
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

  async getMonth(userId: string, month: string) {
    const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
    const start = `${year}-${String(mon).padStart(2, '0')}-01`;
    const endDate = new Date(year, mon, 0).getDate();
    const end = `${year}-${String(mon).padStart(2, '0')}-${String(endDate).padStart(2, '0')}`;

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
      existing ??
      this.entries.create({ user: { id: userId } as any, date: dto.date });
    entity.totalValue = dto.totalValue;
    entity.startTime = dto.startTime;
    entity.endTime = dto.endTime;
    entity.hoursWorked = hoursWorked;
    entity.nightHours = nightHours;
    entity.overtimeDayHours = overtimeDayHours;
    entity.overtimeNightHours = overtimeNightHours;
    return this.entries.save(entity);
  }

  async remove(userId: string, id: string) {
    const entry = await this.entries.findOne({
      where: { id, user: { id: userId } },
    });
    if (!entry) throw new NotFoundException('Entry not found');
    await this.entries.remove(entry);
  }
}
