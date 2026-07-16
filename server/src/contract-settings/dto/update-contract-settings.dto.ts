import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNumber,
  IsOptional,
  ValidateNested,
} from 'class-validator';

export class AkordThresholdDto {
  @IsNumber()
  level: number;

  @IsNumber()
  minValue: number;

  @IsNumber()
  maxValue: number;

  @IsNumber()
  rate: number;
}

export class UpdateContractSettingsDto {
  @IsOptional()
  @IsNumber()
  grossRate?: number;

  @IsOptional()
  @IsNumber()
  nightBonusRate?: number;

  @IsOptional()
  @IsNumber()
  overtimeDayRate?: number;

  @IsOptional()
  @IsNumber()
  overtimeNightRate?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => AkordThresholdDto)
  akordThresholds?: AkordThresholdDto[];
}
