import { IsDateString, IsNumber, IsOptional, Matches, Min } from 'class-validator';
import { INVALID_TIME_MESSAGE, TIME_PATTERN } from '../../../../common/constants/time.constants';

export class UpsertEntryBody {
  @IsDateString()
  public readonly date!: string;

  @IsNumber()
  @Min(0)
  public readonly totalValue!: number;

  @Matches(TIME_PATTERN, { message: INVALID_TIME_MESSAGE })
  public readonly startTime!: string;

  @Matches(TIME_PATTERN, { message: INVALID_TIME_MESSAGE })
  public readonly endTime!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  public readonly managerialHours?: number;
}
