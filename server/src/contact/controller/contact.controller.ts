import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { EMAIL_SENDING_THROTTLE } from '../../common/constants/throttle.constants';
import { Public } from '../../common/decorators/public.decorator';
import { CONTACT_ROUTES } from '../constants/contact.routes';
import { SendContactBody } from '../dto';
import { ContactService } from '../services/contact.service';

@Controller(CONTACT_ROUTES.ROOT)
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Public()
  @Throttle(EMAIL_SENDING_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post()
  public async send(@Body() body: SendContactBody): Promise<void> {
    await this.contactService.send(body);
  }
}
