import {
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';

export class UpsertEntryDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0)
  totalValue: number;

  @IsNumber()
  @Min(0)
  hoursWorked: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  nightHours?: number;

  @IsOptional()
  @IsBoolean()
  housingApplies?: boolean;
}
