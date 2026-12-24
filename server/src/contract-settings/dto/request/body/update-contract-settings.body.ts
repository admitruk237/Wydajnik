import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { ALLOWED_SETTLEMENT_PERIOD_MONTHS, MAX_AKORD_THRESHOLDS } from '../../../constants/contract-settings.constants';

export class AkordThresholdBody {
  @IsNumber()
  public readonly level!: number;

  @IsNumber()
  @Min(0)
  public readonly minValue!: number;

  @IsNumber()
  @Min(0)
  public readonly maxValue!: number;

  @IsNumber()
  @Min(0)
  public readonly rate!: number;
}

export class UpdateContractSettingsBody {
  @IsOptional()
  @IsNumber()
  @Min(0)
  public readonly monthlySalary?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  public readonly minimumWage?: number;

  @IsOptional()
  @IsBoolean()
  public readonly isUnder26?: boolean;

  @IsOptional()
  @IsBoolean()
  public readonly ppkEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  public readonly elevatedTaxCosts?: boolean;

  @IsOptional()
  @IsIn(ALLOWED_SETTLEMENT_PERIOD_MONTHS)
  public readonly settlementPeriodMonths?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_AKORD_THRESHOLDS)
  @ValidateNested({ each: true })
  @Type(() => AkordThresholdBody)
  public readonly akordThresholds?: AkordThresholdBody[];
}
