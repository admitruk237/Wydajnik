import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Put, Query } from '@nestjs/common';
import { CurrentUser, type JwtUser } from '../../common/decorators/current-user.decorator';
import { MonthQuery } from '../../common/dto';
import { currentUtcMonth } from '../../common/utils/month.util';
import { SCHEDULE_ROUTES } from '../constants/schedule.routes';
import { SaveScheduleBody, ScheduleDateParam, type ScheduleDaysResponse } from '../dto';
import { ScheduleService } from '../services/schedule.service';

@Controller(SCHEDULE_ROUTES.ROOT)
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Get()
  public getMonth(@CurrentUser() { userId }: JwtUser, @Query() { month }: MonthQuery): Promise<ScheduleDaysResponse> {
    return this.scheduleService.getMonth(userId, month ?? currentUtcMonth());
  }

  @Put()
  public save(@CurrentUser() { userId }: JwtUser, @Body() body: SaveScheduleBody): Promise<ScheduleDaysResponse> {
    return this.scheduleService.save(userId, body);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(SCHEDULE_ROUTES.BY_DATE)
  public async remove(@CurrentUser() { userId }: JwtUser, @Param() { date }: ScheduleDateParam): Promise<void> {
    await this.scheduleService.remove(userId, date);
  }
}
