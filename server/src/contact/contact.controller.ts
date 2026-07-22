import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { ContactService } from './contact.service';
import { SendContactDto } from './dto/send-contact.dto';
import { CONTACT_ROUTES } from './constants/contact.routes';

const CONTACT_SUBMIT_THROTTLE = { default: { limit: 3, ttl: 60_000 } };

@Controller(CONTACT_ROUTES.ROOT)
export class ContactController {
  constructor(private readonly contact: ContactService) {}

  @Public()
  @Throttle(CONTACT_SUBMIT_THROTTLE)
  @HttpCode(200)
  @Post()
  async send(@Body() dto: SendContactDto): Promise<void> {
    await this.contact.send(dto);
  }
}
