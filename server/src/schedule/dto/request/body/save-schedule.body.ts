import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsNumber, IsOptional, Matches, ValidateNested } from 'class-validator';
import {
  DATE_PATTERN,
  INVALID_DATE_MESSAGE,
  INVALID_TIME_MESSAGE,
  TIME_PATTERN,
} from '../../../../common/constants/time.constants';
import {
  LEAVE_HOURS_MAX_DECIMAL_PLACES,
  MAX_DAYS_PER_SAVE,
  PARTIAL_LEAVE_TYPES,
  SCHEDULE_DAY_TYPES,
} from '../../../constants/schedule.constants';
import type { PartialLeaveType, ScheduleDayType } from '../../../types/schedule.types';

export class ScheduleDayBody {
  @Matches(DATE_PATTERN, { message: INVALID_DATE_MESSAGE })
  public readonly date!: string;

  @IsIn(SCHEDULE_DAY_TYPES)
  public readonly dayType!: ScheduleDayType;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: INVALID_TIME_MESSAGE })
  public readonly shiftStart?: string | null;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: INVALID_TIME_MESSAGE })
  public readonly shiftEnd?: string | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: LEAVE_HOURS_MAX_DECIMAL_PLACES })
  public readonly leaveHours?: number | null;

  @IsOptional()
  @IsIn(PARTIAL_LEAVE_TYPES)
  public readonly partialLeaveType?: PartialLeaveType | null;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: INVALID_TIME_MESSAGE })
  public readonly partialLeaveStart?: string | null;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: INVALID_TIME_MESSAGE })
  public readonly partialLeaveEnd?: string | null;
}

export class SaveScheduleBody {
  @IsArray()
  @ArrayMaxSize(MAX_DAYS_PER_SAVE)
  @ValidateNested({ each: true })
  @Type(() => ScheduleDayBody)
  public readonly days!: ScheduleDayBody[];
}
