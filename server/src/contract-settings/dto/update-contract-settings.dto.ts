import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';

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
  grossRate?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  nightBonusRate?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  overtimeDayRate?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  overtimeNightRate?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => AkordThresholdDto)
  akordThresholds?: AkordThresholdDto[];
}
