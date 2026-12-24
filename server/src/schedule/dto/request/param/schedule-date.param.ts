import { Matches } from 'class-validator';
import { DATE_PATTERN, INVALID_DATE_MESSAGE } from '../../../../common/constants/time.constants';

export class ScheduleDateParam {
  @Matches(DATE_PATTERN, { message: INVALID_DATE_MESSAGE })
  public readonly date!: string;
}
