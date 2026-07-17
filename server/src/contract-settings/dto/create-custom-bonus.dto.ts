import { IsNumber, IsString, Min, MaxLength, MinLength } from 'class-validator';

export class CreateCustomBonusDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsNumber()
  @Min(0)
  amount: number;
}
