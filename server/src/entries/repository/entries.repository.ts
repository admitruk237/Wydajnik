import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { DailyEntry } from '../entities/daily-entry.entity';

type EntryValues = Omit<
  DailyEntry,
  'id' | 'user' | 'date' | 'dayOffPaidMonth' | 'dayOffPaidAmount' | 'createdAt' | 'updatedAt'
>;

@Injectable()
export class EntriesRepository {
  constructor(@InjectRepository(DailyEntry) private readonly entries: Repository<DailyEntry>) {}

  public findRange(userId: string, start: string, end: string): Promise<DailyEntry[]> {
    return this.entries.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });
  }

  public findPaidIntoMonth(userId: string, month: string): Promise<DailyEntry[]> {
    return this.entries.find({ where: { user: { id: userId }, dayOffPaidMonth: month } });
  }

  public findByDate(userId: string, date: string): Promise<DailyEntry | null> {
    return this.entries.findOne({ where: { user: { id: userId }, date } });
  }

  public findById(userId: string, id: string): Promise<DailyEntry | null> {
    return this.entries.findOne({ where: { id, user: { id: userId } } });
  }

  public async upsertByDate(userId: string, date: string, values: EntryValues): Promise<DailyEntry> {
    const existing = await this.findByDate(userId, date);
    const entity = existing ?? this.entries.create({ user: { id: userId }, date });
    return this.entries.save(Object.assign(entity, values));
  }

  public save(entry: DailyEntry): Promise<DailyEntry> {
    return this.entries.save(entry);
  }

  public async remove(entry: DailyEntry): Promise<void> {
    await this.entries.remove(entry);
  }
}
