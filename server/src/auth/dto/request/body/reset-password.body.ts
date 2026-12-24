import { IsString, IsUUID, MinLength } from 'class-validator';
import { MIN_PASSWORD_LENGTH } from '../../../constants/auth.constants';

export class ResetPasswordBody {
  @IsUUID()
  public readonly uid!: string;

  @IsString()
  public readonly token!: string;

  @MinLength(MIN_PASSWORD_LENGTH)
  public readonly newPassword!: string;
}
