import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class SendContactDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  message: string;
}
