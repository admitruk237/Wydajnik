import { IsNumber, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCustomBonusDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsNumber()
  amount: number;
}
