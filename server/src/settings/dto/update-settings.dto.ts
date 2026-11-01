import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class ThresholdDto {
  @IsNumber()
  level: number;

  @IsNumber()
  minValue: number;

  @IsNumber()
  maxValue: number;

  @IsNumber()
  rate: number;
}

export class UpdateSettingsDto {
  @IsOptional()
  @IsIn(['points', 'packages'])
  productivityMeasure?: 'points' | 'packages';

  @IsOptional()
  @IsIn(['per_hour', 'per_package'])
  paymentType?: 'per_hour' | 'per_package';

  @IsOptional()
  @IsBoolean()
  nightBonusEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  nightBonusRate?: number;

  @IsOptional()
  @IsBoolean()
  housingBonusEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  housingBonusAmount?: number;

  @IsOptional()
  @IsBoolean()
  agencyPaysVacation?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  vacationHourlyRate?: number;

  @IsOptional()
  @IsBoolean()
  agencyPaysSickLeave?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  sickLeavePercent?: number;

  @IsOptional()
  @IsIn(['uk', 'pl', 'en', 'ro'])
  language?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsIn(['zlecenie', 'umowa_o_prace'])
  employmentType?: 'zlecenie' | 'umowa_o_prace';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ThresholdDto)
  thresholds?: ThresholdDto[];
}
