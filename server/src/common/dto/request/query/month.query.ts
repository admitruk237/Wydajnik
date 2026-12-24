import { IsOptional, Matches } from 'class-validator';
import { INVALID_MONTH_MESSAGE, MONTH_PATTERN } from '../../../constants/time.constants';

export class MonthQuery {
  @IsOptional()
  @Matches(MONTH_PATTERN, { message: INVALID_MONTH_MESSAGE })
  public readonly month?: string;
}
