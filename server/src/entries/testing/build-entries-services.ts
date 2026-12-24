import type { Repository } from 'typeorm';
import { CalculationService } from '../../calculation/services/calculation.service';
import { ContractCalculationService } from '../../calculation/services/contract-calculation.service';
import { mockOf } from '../../common/testing/mock-of';
import type { ContractSettingsService } from '../../contract-settings/services/contract-settings.service';
import type { ScheduleDay } from '../../schedule/types/schedule.types';
import type { ScheduleService } from '../../schedule/services/schedule.service';
import type { SettingsService } from '../../settings/services/settings.service';
import type { DailyEntry } from '../entities/daily-entry.entity';
import { EntriesRepository } from '../repository/entries.repository';
import { DayOffWorkService } from '../services/day-off-work.service';
import { DerivedEntriesService } from '../services/derived-entries.service';
import { EntriesService } from '../services/entries.service';
import { LeaveSummaryService } from '../services/leave-summary.service';
import { MonthSummaryService } from '../services/month-summary.service';

export type StoredEntry = Partial<DailyEntry> & { date: string };
export type PlannedDay = Partial<ScheduleDay> & { date: string };

interface EntryFilter {
  id?: string;
  date?: string | { value: [string, string] };
  dayOffPaidMonth?: string;
}

interface Stand {
  stored?: StoredEntry[];
  planned?: PlannedDay[];
  settings?: object;
  contractSettings?: object;
}

interface EntriesStand {
  entriesService: EntriesService;
  monthSummaryService: MonthSummaryService;
  dayOffWorkService: DayOffWorkService;
  saved: StoredEntry[];
}

function matches(entry: StoredEntry, { id, date, dayOffPaidMonth }: EntryFilter): boolean {
  if (id !== undefined && entry.id !== id) return false;
  if (dayOffPaidMonth !== undefined && entry.dayOffPaidMonth !== dayOffPaidMonth) return false;
  if (typeof date === 'string') return entry.date === date;
  return !date || (entry.date >= date.value[0] && entry.date <= date.value[1]);
}

export function buildEntriesServices({
  stored = [],
  planned = [],
  settings = {},
  contractSettings = {},
}: Stand): EntriesStand {
  const saved: StoredEntry[] = [];
  const rows = stored.map((entry) => ({ managerialHours: 0, ...entry }));
  const typeormRepository = mockOf<Repository<DailyEntry>>({
    find: ({ where }: { where: EntryFilter }) => Promise.resolve(rows.filter((entry) => matches(entry, where))),
    findOne: ({ where }: { where: EntryFilter }) =>
      Promise.resolve(rows.find((entry) => matches(entry, where)) ?? null),
    create: (entry: StoredEntry) => entry,
    save: (entry: StoredEntry) => {
      saved.push(entry);
      return Promise.resolve(entry);
    },
  });
  const scheduleService = mockOf<ScheduleService>({
    findRange: (_userId: string, start: string, end: string) =>
      Promise.resolve(planned.filter(({ date }) => date >= start && date <= end)),
    findByDate: (_userId: string, date: string) => Promise.resolve(planned.find((plan) => plan.date === date) ?? null),
  });
  const settingsService = mockOf<SettingsService>({ getForUser: () => Promise.resolve(settings) });
  const contractSettingsService = mockOf<ContractSettingsService>({
    getForUser: () => Promise.resolve(contractSettings),
  });

  const entriesRepository = new EntriesRepository(typeormRepository);
  const calculationService = new CalculationService();
  const contractCalculationService = new ContractCalculationService();
  const derivedEntriesService = new DerivedEntriesService(entriesRepository, scheduleService);
  const dayOffWorkService = new DayOffWorkService(
    entriesRepository,
    derivedEntriesService,
    scheduleService,
    settingsService,
    contractSettingsService,
  );
  const leaveSummaryService = new LeaveSummaryService(
    derivedEntriesService,
    scheduleService,
    calculationService,
    contractCalculationService,
  );

  return {
    entriesService: new EntriesService(entriesRepository, scheduleService),
    monthSummaryService: new MonthSummaryService(
      derivedEntriesService,
      leaveSummaryService,
      dayOffWorkService,
      calculationService,
      contractCalculationService,
      settingsService,
      contractSettingsService,
    ),
    dayOffWorkService,
    saved,
  };
}
