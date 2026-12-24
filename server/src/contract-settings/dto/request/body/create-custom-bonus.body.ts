import { IsNotEmpty, IsNumber, IsString, MaxLength, Min } from 'class-validator';
import { MAX_BONUS_NAME_LENGTH } from '../../../constants/contract-settings.constants';

export class CreateCustomBonusBody {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_BONUS_NAME_LENGTH)
  public readonly name!: string;

  @IsNumber()
  @Min(0)
  public readonly amount!: number;
}
