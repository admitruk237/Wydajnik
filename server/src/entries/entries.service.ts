import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { DailyEntry } from './entities/daily-entry.entity';
import { CalculationService } from '../calculation/calculation.service';
import { SettingsService } from '../settings/settings.service';
import { UpsertEntryDto } from './dto/upsert-entry.dto';
import { CalcSettings, DailyInput } from '../calculation/calculation.types';
import { computeShift } from './shift-time.util';

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(DailyEntry)
    private readonly entries: Repository<DailyEntry>,
    private readonly calc: CalculationService,
    private readonly settings: SettingsService,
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

  private toInput(e: DailyEntry): DailyInput {
    return {
      totalValue: Number(e.totalValue),
      hoursWorked: Number(e.hoursWorked),
      nightHours: Number(e.nightHours),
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

    const settings = this.toCalcSettings(
      await this.settings.getForUser(userId),
    );
    const inputs = rows.map((r) => this.toInput(r));

    return {
      days: rows.map((row) => ({
        id: row.id,
        date: row.date,
        totalValue: Number(row.totalValue),
        hoursWorked: Number(row.hoursWorked),
        nightHours: Number(row.nightHours),
        startTime: row.startTime.slice(0, 5),
        endTime: row.endTime.slice(0, 5),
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
