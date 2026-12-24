import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, type JwtUser } from '../../common/decorators/current-user.decorator';
import { MonthQuery, UuidIdParam } from '../../common/dto';
import { currentUtcMonth } from '../../common/utils/month.util';
import { ENTRIES_ROUTES } from '../constants/entries.routes';
import { CreateSummaryEntryBody, UpsertEntryBody, type DayOffPayoutResponse, type MonthResponse } from '../dto';
import type { DailyEntry } from '../entities/daily-entry.entity';
import { DayOffWorkService } from '../services/day-off-work.service';
import { EntriesService } from '../services/entries.service';
import { MonthSummaryService } from '../services/month-summary.service';

@Controller(ENTRIES_ROUTES.ROOT)
export class EntriesController {
  constructor(
    private readonly entriesService: EntriesService,
    private readonly monthSummaryService: MonthSummaryService,
    private readonly dayOffWorkService: DayOffWorkService,
  ) {}

  @Get()
  public getMonth(@CurrentUser() { userId }: JwtUser, @Query() { month }: MonthQuery): Promise<MonthResponse> {
    return this.monthSummaryService.getMonth(userId, month ?? currentUtcMonth());
  }

  @Post()
  public upsert(@CurrentUser() { userId }: JwtUser, @Body() body: UpsertEntryBody): Promise<DailyEntry> {
    return this.entriesService.upsert(userId, body);
  }

  @Post(ENTRIES_ROUTES.SUMMARY)
  public createSummary(@CurrentUser() { userId }: JwtUser, @Body() body: CreateSummaryEntryBody): Promise<DailyEntry> {
    return this.entriesService.createSummary(userId, body);
  }

  @Post(ENTRIES_ROUTES.DAY_OFF_PAYOUT)
  public markDayOffPaid(
    @CurrentUser() { userId }: JwtUser,
    @Param() { id }: UuidIdParam,
  ): Promise<DayOffPayoutResponse> {
    return this.dayOffWorkService.markPaid(userId, id, new Date());
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(ENTRIES_ROUTES.BY_ID)
  public async remove(@CurrentUser() { userId }: JwtUser, @Param() { id }: UuidIdParam): Promise<void> {
    await this.entriesService.remove(userId, id);
  }
}
