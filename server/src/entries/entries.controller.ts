import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { EntriesService } from './entries.service';
import { UpsertEntryDto } from './dto/upsert-entry.dto';
import { CreateSummaryEntryDto } from './dto/create-summary-entry.dto';
import { ENTRIES_ROUTES } from './constants/entries.routes';

// Protected by the global JwtAuthGuard (see app.module.ts) — no @UseGuards needed here.
@Controller(ENTRIES_ROUTES.ROOT)
export class EntriesController {
  constructor(private readonly entries: EntriesService) {}

  @Get()
  getMonth(@CurrentUser() user: JwtUser, @Query('month') month: string) {
    const target = month ?? new Date().toISOString().slice(0, 7);
    return this.entries.getMonth(user.userId, target);
  }

  @Post()
  upsert(@CurrentUser() user: JwtUser, @Body() dto: UpsertEntryDto) {
    return this.entries.upsert(user.userId, dto);
  }

  @Post(ENTRIES_ROUTES.SUMMARY)
  createSummary(@CurrentUser() user: JwtUser, @Body() dto: CreateSummaryEntryDto) {
    return this.entries.createSummary(user.userId, dto);
  }

  @Post(ENTRIES_ROUTES.DAY_OFF_PAYOUT)
  markDayOffPaid(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.entries.markDayOffPaid(user.userId, id, new Date());
  }

  @HttpCode(204)
  @Delete(ENTRIES_ROUTES.BY_ID)
  remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.entries.remove(user.userId, id);
  }
}
