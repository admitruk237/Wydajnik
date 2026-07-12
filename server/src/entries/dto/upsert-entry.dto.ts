import { IsDateString, IsNumber, Matches, Min } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class UpsertEntryDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0)
  totalValue: number;

  @Matches(TIME_PATTERN, { message: 'startTime must be in HH:mm format' })
  startTime: string;

  @Matches(TIME_PATTERN, { message: 'endTime must be in HH:mm format' })
  endTime: string;
}
