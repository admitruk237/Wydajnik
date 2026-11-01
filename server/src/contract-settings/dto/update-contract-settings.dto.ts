import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { ALLOWED_SETTLEMENT_PERIOD_MONTHS } from '../constants/settlement-period.constants';

export class AkordThresholdDto {
  @IsNumber()
  level: number;

  @IsNumber()
  @Min(0)
  minValue: number;

  @IsNumber()
  @Min(0)
  maxValue: number;

  @IsNumber()
  @Min(0)
  rate: number;
}

export class UpdateContractSettingsDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlySalary?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minimumWage?: number;

  @IsOptional()
  @IsBoolean()
  isUnder26?: boolean;

  @IsOptional()
  @IsBoolean()
  ppkEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  elevatedTaxCosts?: boolean;

  @IsOptional()
  @IsIn(ALLOWED_SETTLEMENT_PERIOD_MONTHS)
  settlementPeriodMonths?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => AkordThresholdDto)
  akordThresholds?: AkordThresholdDto[];
}
