import { IsNumber, Min } from 'class-validator';

export class CreateSummaryEntryDto {
  @IsNumber()
  @Min(0)
  totalValue: number;

  @IsNumber()
  @Min(0.01)
  hoursWorked: number;

  @IsNumber()
  @Min(0)
  nightHours: number;
}
