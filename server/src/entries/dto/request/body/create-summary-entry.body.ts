import { IsNumber, IsOptional, Min } from 'class-validator';
import { MIN_SUMMARY_HOURS } from '../../../constants/entries.constants';

export class CreateSummaryEntryBody {
  @IsNumber()
  @Min(0)
  public readonly totalValue!: number;

  @IsNumber()
  @Min(MIN_SUMMARY_HOURS)
  public readonly hoursWorked!: number;

  @IsNumber()
  @Min(0)
  public readonly nightHours!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  public readonly managerialHours?: number;
}
