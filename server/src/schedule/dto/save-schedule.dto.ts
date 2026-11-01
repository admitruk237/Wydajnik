import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  Matches,
  ValidateNested,
} from 'class-validator';
import {
  DATE_PATTERN,
  LEAVE_HOURS_MAX_DECIMAL_PLACES,
  PARTIAL_LEAVE_TYPES,
  SCHEDULE_DAY_TYPES,
  TIME_PATTERN,
} from '../constants/schedule.constants';
import type { PartialLeaveType, ScheduleDayType } from '../schedule.types';

const MAX_DAYS_PER_SAVE = 400;

export class ScheduleDayDto {
  @Matches(DATE_PATTERN, { message: 'date must be in YYYY-MM-DD format' })
  date: string;

  @IsIn(SCHEDULE_DAY_TYPES)
  dayType: ScheduleDayType;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'shiftStart must be in HH:mm format' })
  shiftStart?: string | null;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'shiftEnd must be in HH:mm format' })
  shiftEnd?: string | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: LEAVE_HOURS_MAX_DECIMAL_PLACES })
  leaveHours?: number | null;

  @IsOptional()
  @IsIn(PARTIAL_LEAVE_TYPES)
  partialLeaveType?: PartialLeaveType | null;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'partialLeaveStart must be in HH:mm format' })
  partialLeaveStart?: string | null;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'partialLeaveEnd must be in HH:mm format' })
  partialLeaveEnd?: string | null;
}

export class SaveScheduleDto {
  @IsArray()
  @ArrayMaxSize(MAX_DAYS_PER_SAVE)
  @ValidateNested({ each: true })
  @Type(() => ScheduleDayDto)
  days: ScheduleDayDto[];
}
