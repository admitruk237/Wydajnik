import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { MIN_PASSWORD_LENGTH } from '../../../constants/auth.constants';

export class RegisterBody {
  @IsEmail()
  public readonly email!: string;

  @MinLength(MIN_PASSWORD_LENGTH)
  public readonly password!: string;

  @IsOptional()
  @IsString()
  public readonly displayName?: string;
}
