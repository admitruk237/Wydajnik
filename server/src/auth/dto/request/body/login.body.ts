import { IsEmail, IsString } from 'class-validator';

export class LoginBody {
  @IsEmail()
  public readonly email!: string;

  @IsString()
  public readonly password!: string;
}
