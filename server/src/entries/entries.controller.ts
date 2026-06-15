import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { EntriesService } from './entries.service';
import { UpsertEntryDto } from './dto/upsert-entry.dto';

@UseGuards(JwtAuthGuard)
@Controller('entries')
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

  @HttpCode(204)
  @Delete(':id')
  remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.entries.remove(user.userId, id);
  }
}
