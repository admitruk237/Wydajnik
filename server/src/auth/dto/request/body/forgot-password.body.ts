import { IsEmail } from 'class-validator';

export class ForgotPasswordBody {
  @IsEmail()
  public readonly email!: string;
}
