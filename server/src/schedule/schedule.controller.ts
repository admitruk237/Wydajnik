import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { ScheduleService } from './schedule.service';
import { SaveScheduleDto } from './dto/save-schedule.dto';
import { SCHEDULE_ROUTES } from './constants/schedule.routes';

@Controller(SCHEDULE_ROUTES.ROOT)
export class ScheduleController {
  constructor(private readonly schedule: ScheduleService) {}

  @Get()
  getMonth(@CurrentUser() user: JwtUser, @Query('month') month: string) {
    const target = month ?? new Date().toISOString().slice(0, 7);
    return this.schedule.getMonth(user.userId, target);
  }

  @Put()
  save(@CurrentUser() user: JwtUser, @Body() dto: SaveScheduleDto) {
    return this.schedule.save(user.userId, dto);
  }

  @HttpCode(204)
  @Delete(SCHEDULE_ROUTES.BY_DATE)
  remove(@CurrentUser() user: JwtUser, @Param('date') date: string) {
    return this.schedule.remove(user.userId, date);
  }
}
