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
import {
  EMPLOYMENT_TYPES,
  LANGUAGES,
  MAX_PERCENT,
  MAX_THRESHOLDS,
  PAYMENT_TYPES,
  PRODUCTIVITY_MEASURES,
} from '../../../constants/settings.constants';
import type { EmploymentType, Language, PaymentType, ProductivityMeasure } from '../../../types/settings.types';

export class ThresholdBody {
  @IsNumber()
  public readonly level!: number;

  @IsNumber()
  public readonly minValue!: number;

  @IsNumber()
  public readonly maxValue!: number;

  @IsNumber()
  public readonly rate!: number;
}

export class UpdateSettingsBody {
  @IsOptional()
  @IsIn(PRODUCTIVITY_MEASURES)
  public readonly productivityMeasure?: ProductivityMeasure;

  @IsOptional()
  @IsIn(PAYMENT_TYPES)
  public readonly paymentType?: PaymentType;

  @IsOptional()
  @IsBoolean()
  public readonly nightBonusEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  public readonly nightBonusRate?: number;

  @IsOptional()
  @IsBoolean()
  public readonly housingBonusEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  public readonly housingBonusAmount?: number;

  @IsOptional()
  @IsBoolean()
  public readonly agencyPaysVacation?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  public readonly vacationHourlyRate?: number;

  @IsOptional()
  @IsBoolean()
  public readonly agencyPaysSickLeave?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(MAX_PERCENT)
  public readonly sickLeavePercent?: number;

  @IsOptional()
  @IsIn(LANGUAGES)
  public readonly language?: Language;

  @IsOptional()
  @IsString()
  public readonly currency?: string;

  @IsOptional()
  @IsIn(EMPLOYMENT_TYPES)
  public readonly employmentType?: EmploymentType;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_THRESHOLDS)
  @ValidateNested({ each: true })
  @Type(() => ThresholdBody)
  public readonly thresholds?: ThresholdBody[];
}
