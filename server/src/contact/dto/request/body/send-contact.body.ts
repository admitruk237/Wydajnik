import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { MAX_CONTACT_MESSAGE_LENGTH, MAX_CONTACT_NAME_LENGTH } from '../../../constants/contact.constants';

export class SendContactBody {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_CONTACT_NAME_LENGTH)
  public readonly name!: string;

  @IsEmail()
  public readonly email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_CONTACT_MESSAGE_LENGTH)
  public readonly message!: string;
}
